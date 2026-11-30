import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { callSheet } from "@/lib/sheet";
import { refreshStore } from "@/lib/store";
import { inCity, isValidCoords } from "@/lib/delivery";
import { pickupReadiness, type PickupPoint } from "@/data/pickup-points";

const text = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

function validate(raw: Record<string, unknown>): { ok: true; value: PickupPoint } | { ok: false; error: string } {
  const id = text(raw.id, 40).toLowerCase();
  if (!/^pickup-[a-z0-9-]{2,30}$/.test(id)) return { ok: false, error: "Pickup id must start with 'pickup-'." };
  const slug = text(raw.slug, 40).toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return { ok: false, error: "Page address (slug) must be lowercase letters, numbers and dashes." };
  const lat = raw.lat === "" || raw.lat === null || raw.lat === undefined ? null : Number(raw.lat);
  const lng = raw.lng === "" || raw.lng === null || raw.lng === undefined ? null : Number(raw.lng);
  if ((lat === null) !== (lng === null)) return { ok: false, error: "Enter both latitude and longitude, or neither." };
  if (lat !== null && lng !== null && (!isValidCoords({ lat, lng }) || !inCity({ lat, lng }, "Hyderabad")))
    return { ok: false, error: "Those coordinates are not in Hyderabad. Check the pin (or that latitude/longitude aren't swapped)." };
  const phone = String(raw.phone || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: "Contact number must be a 10-digit mobile number." };
  const pincode = String(raw.pincode || "").replace(/\D/g, "");
  if (pincode && !/^\d{6}$/.test(pincode)) return { ok: false, error: "Pincode must be 6 digits." };
  let pickupFee: number | null = null;
  if (raw.pickupFee !== "" && raw.pickupFee !== null && raw.pickupFee !== undefined) {
    pickupFee = Number(raw.pickupFee);
    if (!Number.isInteger(pickupFee) || pickupFee < 0 || pickupFee > 500) return { ok: false, error: "Pickup charge must be ₹0–500." };
  }
  let coldPackPickupFee: number | null = null;
  if (raw.coldPackPickupFee !== "" && raw.coldPackPickupFee !== null && raw.coldPackPickupFee !== undefined) {
    coldPackPickupFee = Number(raw.coldPackPickupFee);
    if (!Number.isInteger(coldPackPickupFee) || coldPackPickupFee < 0 || coldPackPickupFee > 200) return { ok: false, error: "Cold-pack fee must be ₹0–200." };
  }
  const mapsUrl = text(raw.mapsUrl, 500);
  if (mapsUrl && !/^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(mapsUrl))
    return { ok: false, error: "Maps link must be a Google Maps link." };
  const yn = (v: unknown) => (v === "yes" || v === "no" ? v : "") as PickupPoint["refrigerated"];
  const p: PickupPoint = {
    id,
    slug,
    name: text(raw.name, 60) || id,
    publicName: text(raw.publicName, 60),
    area: text(raw.area, 40),
    pincode,
    address: text(raw.address, 300),
    addressApproved: raw.addressApproved === true,
    lat,
    lng,
    coordsVerified: raw.coordsVerified === true && lat !== null,
    mapsUrl,
    phone,
    hours: text(raw.hours, 120),
    instructions: text(raw.instructions, 300),
    access: raw.access === "walk-in" || raw.access === "confirmed-orders-only" ? raw.access : "",
    refrigerated: yn(raw.refrigerated),
    pickupFee,
    coldPackOnPickup: yn(raw.coldPackOnPickup),
    coldPackPickupFee,
    operationalConfirmed: raw.operationalConfirmed === true,
    status: raw.status === "ready" || raw.status === "paused" ? raw.status : "proposed",
  };
  if (p.addressApproved && !p.address) return { ok: false, error: "Enter the address before approving it for public use." };
  if (p.status === "ready") {
    const missing = pickupReadiness(p);
    if (missing.length) return { ok: false, error: `Can't set to Ready yet. Missing: ${missing.join(", ")}.` };
  }
  return { ok: true, value: p };
}

/** Owner only: save pickup points (upsert; never deleted, set to Paused instead). */
export async function PUT(req: Request) {
  const g = await requireStaff(req, ["owner"]);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const b = await readJson<{ items?: Record<string, unknown>[]; expectedRev?: number }>(req);
  if (!b || !Array.isArray(b.items) || !b.items.length || b.items.length > 10) return jsonNoStore({ error: "No pickup points sent." }, 400);
  const rows = [];
  for (const raw of b.items) {
    const v = validate(raw);
    if (!v.ok) return jsonNoStore({ error: v.error }, 400);
    rows.push({ ...v.value, lat: v.value.lat ?? "", lng: v.value.lng ?? "", pickupFee: v.value.pickupFee ?? "", coldPackPickupFee: v.value.coldPackPickupFee ?? "" });
  }
  const r = await callSheet<{ rev: number }>("savePickupPoints", { items: rows, expectedRev: Number(b.expectedRev) || 0, actor: g.session.name });
  if (!r.ok && /Unknown action/i.test(r.error))
    return jsonNoStore({ error: "Not saved: update the Apps Script to v3.3 (Deploy → Manage deployments → New version) first." }, 409);
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshStore();
  return jsonNoStore({ ok: true, rev: (r as { rev: number }).rev });
}
