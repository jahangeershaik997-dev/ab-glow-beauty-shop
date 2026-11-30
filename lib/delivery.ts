import { site } from "@/config/site";
import { branches, getBranch, type Branch } from "@/data/branches";
import {
  defaultHyderabadBranch,
  extraHyderabadPincodes,
  hyderabadRange,
  nizamabadBranch,
  nizamabadPincodes,
  pincodeBranch,
} from "@/data/delivery";

export type DeliveryResult =
  | { ok: true; branch: Branch; zone: "Hyderabad" | "Nizamabad"; distanceKm?: number }
  | { ok: false; reason: string };

export function zoneForPincode(pin: string): "Hyderabad" | "Nizamabad" | null {
  if (!/^\d{6}$/.test(pin)) return null;
  if (nizamabadPincodes.includes(pin)) return "Nizamabad";
  const n = Number(pin);
  if ((n >= hyderabadRange.from && n <= hyderabadRange.to) || extraHyderabadPincodes.includes(pin))
    return "Hyderabad";
  return null;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Nearest branch with coordinates, optionally limited to a city. */
export function nearestBranch(pos: { lat: number; lng: number }, city?: Branch["city"]) {
  let best: { branch: Branch; km: number } | null = null;
  for (const b of branches) {
    if (b.lat === null || b.lng === null) continue;
    if (city && b.city !== city) continue;
    const km = haversineKm(pos, { lat: b.lat, lng: b.lng });
    if (!best || km < best.km) best = { branch: b, km };
  }
  return best;
}

export function resolveDelivery(pin: string, pos?: { lat: number; lng: number } | null): DeliveryResult {
  const zone = zoneForPincode(pin);
  if (!zone) return { ok: false, reason: "Not delivering here yet" };
  if (zone === "Nizamabad") return { ok: true, zone, branch: getBranch(nizamabadBranch)! };
  if (pos) {
    const near = nearestBranch(pos, "Hyderabad");
    if (near && near.km <= site.delivery.maxDistanceKm)
      return { ok: true, zone, branch: near.branch, distanceKm: Math.round(near.km * 10) / 10 };
  }
  const id = pincodeBranch[pin] || defaultHyderabadBranch;
  return { ok: true, zone, branch: getBranch(id) || getBranch(defaultHyderabadBranch)! };
}

/** Current hour in India (IST). */
export function istHour(d = new Date()) {
  return Number(
    new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(d),
  ) % 24;
}

export function deliveryEta(d = new Date()) {
  const { etaMinHours, etaMaxHours, cutoffHour } = site.delivery;
  if (istHour(d) >= cutoffHour) return { sameDay: false, label: "Delivered tomorrow morning" };
  return { sameDay: true, label: `Estimated delivery in ${etaMinHours}–${etaMaxHours} hours` };
}
