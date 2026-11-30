/**
 * Delivery assignment. Pure functions shared by the browser and the server so
 * both always reach the same result. There is NO default/fallback branch.
 *
 * Rules
 * - Zone: Hyderabad (configured range + extra list) or Nizamabad (configured list).
 *   Any other pincode → "unsupported".
 * - By pincode: only an explicit Coverage entry assigns a branch, and the branch
 *   must be active and in the same city as the zone. Label: "Serving branch".
 * - By location: straight-line distance to every active branch in the zone's
 *   city. Used only when ALL of those branches have verified coordinates,
 *   otherwise the comparison would not be reliable. Label: "Nearest branch",
 *   always described as approximate straight-line distance.
 * - Beyond `maxDistanceKm` → no delivery promise.
 */
import { hasVerifiedLocation, type Branch } from "@/data/branches";
import type { DeliverySettings, StoreData } from "./types";

export type City = Branch["city"];
export type Coords = { lat: number; lng: number };
export type AssignMode = "pincode" | "location";

export const CONTACT_MESSAGE = "Please contact us to confirm delivery to this pincode.";
export const UNSUPPORTED_MESSAGE = "Not delivering here yet.";

export type Assignment =
  | { status: "invalid"; message: string }
  | { status: "unsupported"; message: string }
  | { status: "contact"; zone: City; message: string; reason: string }
  | { status: "out_of_range"; zone: City; message: string; reason: string; distanceKm: number; branch: Branch }
  | {
      status: "ok";
      zone: City;
      branch: Branch;
      method: AssignMode;
      label: "Serving branch" | "Nearest branch";
      distanceKm?: number;
      reason: string;
    };

export function zoneForPincode(pin: string, s: DeliverySettings, coverage: Record<string, string>, branches: Branch[]): City | null {
  if (!/^\d{6}$/.test(pin)) return null;
  const mapped = coverage[pin] && branches.find((b) => b.id === coverage[pin]);
  if (mapped) return mapped.city;
  if (s.nizamabadPincodes.includes(pin)) return "Nizamabad";
  const n = Number(pin);
  if ((n >= s.hyderabadPinFrom && n <= s.hyderabadPinTo) || s.extraHyderabadPincodes.includes(pin)) return "Hyderabad";
  return null;
}

export function haversineKm(a: Coords, b: Coords) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function isValidCoords(c: unknown): c is Coords {
  const o = c as Coords;
  return !!o && Number.isFinite(o.lat) && Number.isFinite(o.lng) && Math.abs(o.lat) <= 90 && Math.abs(o.lng) <= 180;
}

/** Round to ~110 m. We never need (or store) more precision than this. */
export function coarsen(c: Coords): Coords {
  return { lat: Math.round(c.lat * 1000) / 1000, lng: Math.round(c.lng * 1000) / 1000 };
}

export type LocationComparison =
  | { ok: true; branch: Branch; distanceKm: number; compared: number }
  | { ok: false; reason: string; missing: Branch[] };

/** Nearest active branch by straight-line distance, only if every candidate is mapped. */
export function compareByLocation(pos: Coords, branches: Branch[], city?: City): LocationComparison {
  const candidates = branches.filter((b) => b.active && (!city || b.city === city));
  if (!candidates.length) return { ok: false, reason: "No active stores in this area.", missing: [] };
  const missing = candidates.filter((b) => !hasVerifiedLocation(b));
  if (missing.length) {
    return {
      ok: false,
      missing,
      reason:
        missing.length === candidates.length
          ? "Our store locations are not mapped yet, so we cannot work out the nearest store from your location."
          : `${missing.length} of ${candidates.length} stores${city ? ` in ${city}` : ""} are not mapped yet, so we cannot reliably tell which store is nearest.`,
    };
  }
  let best = { branch: candidates[0], km: Infinity };
  for (const b of candidates) {
    const km = haversineKm(pos, { lat: b.lat!, lng: b.lng! });
    if (km < best.km) best = { branch: b, km };
  }
  return { ok: true, branch: best.branch, distanceKm: Math.round(best.km * 10) / 10, compared: candidates.length };
}

export function resolveDelivery(
  store: Pick<StoreData, "branches" | "coverage" | "settings">,
  input: { pincode: string; mode?: AssignMode; coords?: Coords | null },
): Assignment {
  const pin = String(input.pincode || "").trim();
  if (!/^\d{6}$/.test(pin)) return { status: "invalid", message: "Enter a valid 6-digit pincode." };
  const zone = zoneForPincode(pin, store.settings, store.coverage, store.branches);
  if (!zone) return { status: "unsupported", message: UNSUPPORTED_MESSAGE };

  if (input.mode === "location") {
    if (!input.coords || !isValidCoords(input.coords))
      return { status: "contact", zone, message: CONTACT_MESSAGE, reason: "Location not available." };
    const cmp = compareByLocation(input.coords, store.branches, zone);
    if (!cmp.ok) return { status: "contact", zone, message: CONTACT_MESSAGE, reason: cmp.reason };
    if (cmp.distanceKm > store.settings.maxDistanceKm)
      return {
        status: "out_of_range",
        zone,
        branch: cmp.branch,
        distanceKm: cmp.distanceKm,
        message: "This location is outside our same-day delivery area.",
        reason: `Closest store is ${cmp.branch.name}, about ${cmp.distanceKm} km away in a straight line; delivery radius is ${store.settings.maxDistanceKm} km.`,
      };
    return {
      status: "ok",
      zone,
      branch: cmp.branch,
      method: "location",
      label: "Nearest branch",
      distanceKm: cmp.distanceKm,
      reason: `Nearest of ${cmp.compared} mapped ${zone} stores, about ${cmp.distanceKm} km in a straight line (approximate, not driving distance).`,
    };
  }

  const id = store.coverage[pin];
  const branch = id ? store.branches.find((b) => b.id === id) : undefined;
  if (!id) return { status: "contact", zone, message: CONTACT_MESSAGE, reason: `Pincode ${pin} has no serving branch configured.` };
  if (!branch || !branch.active)
    return { status: "contact", zone, message: CONTACT_MESSAGE, reason: `Pincode ${pin} is mapped to an unavailable branch (${id}).` };
  if (branch.city !== zone)
    return { status: "contact", zone, message: CONTACT_MESSAGE, reason: `Pincode ${pin} is mapped to ${branch.name}, which is outside ${zone}.` };
  return {
    status: "ok",
    zone,
    branch,
    method: "pincode",
    label: "Serving branch",
    reason: `Pincode ${pin} is assigned to ${branch.name} in the delivery coverage list.`,
  };
}

/** Branches an order in this zone may be reassigned to. */
export function eligibleBranches(branches: Branch[], zone: City | null) {
  return branches.filter((b) => b.active && zone && b.city === zone);
}

/** Current hour in India (IST). */
export function istHour(d = new Date()) {
  return (
    Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(d)) % 24
  );
}

export function deliveryEta(s: DeliverySettings, d = new Date()) {
  if (istHour(d) >= s.cutoffHour) return { sameDay: false, label: "Delivered tomorrow morning" };
  return { sameDay: true, label: `Estimated delivery in ${s.etaMinHours}–${s.etaMaxHours} hours` };
}

/** Parse "lat,lng" or a Google Maps URL containing coordinates. */
export function parseCoords(text: string): Coords | null {
  const t = decodeURIComponent(String(text || ""));
  const pats = [/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/];
  for (const re of pats) {
    const m = t.match(re);
    if (m) {
      const c = { lat: Number(m[1]), lng: Number(m[2]) };
      if (isValidCoords(c)) return c;
    }
  }
  return null;
}

/** Rough city bounding boxes, to catch swapped or mistyped coordinates. */
export const cityBounds: Record<City, { minLat: number; maxLat: number; minLng: number; maxLng: number }> = {
  Hyderabad: { minLat: 17.1, maxLat: 17.75, minLng: 78.1, maxLng: 78.85 },
  Nizamabad: { minLat: 18.55, maxLat: 18.8, minLng: 77.95, maxLng: 78.25 },
};

export function inCity(c: Coords, city: City) {
  const b = cityBounds[city];
  return c.lat >= b.minLat && c.lat <= b.maxLat && c.lng >= b.minLng && c.lng <= b.maxLng;
}
