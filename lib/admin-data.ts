import "server-only";
import { parseCoupons } from "./coupons";
import { site } from "@/config/site";
import type { Product, Category } from "@/data/products";
import type { Branch } from "@/data/branches";
import { callSheet, sheetConfig } from "./sheet";
import { getSnapshot } from "./snapshot";
import { cityBounds, inCity, isValidCoords, zoneForPincode, type City } from "./delivery";
import type { DeliverySettings, StoreData } from "./types";

export const ORDER_STATUSES = ["New", "Accepted", "Packed", "Dispatched", "Delivered", "Ready for pickup", "Collected", "Cancelled"] as const;
/** Status steps per fulfilment method. Payment status is tracked separately. */
export const DELIVERY_STATUSES = ["New", "Accepted", "Packed", "Dispatched", "Delivered", "Cancelled"] as const;
export const PICKUP_STATUSES = ["New", "Accepted", "Packed", "Ready for pickup", "Collected", "Cancelled"] as const;
export const statusesFor = (fulfilment: string): readonly string[] => (fulfilment === "pickup" ? PICKUP_STATUSES : DELIVERY_STATUSES);
export const PENDING_STATUSES = ["New", "Accepted", "Packed", "Dispatched", "Ready for pickup"];
/** Handed over to the customer (delivered or collected). */
export const DONE_STATUSES = ["Delivered", "Collected"];
export const PAYMENT_STATUSES = ["Unpaid", "Paid online", "Collected", "Refunded"] as const;
/** Money counts as collected only when explicitly recorded as such. */
export const COLLECTED_PAYMENT = ["Paid online", "Collected"];

export type OrderRecord = {
  orderId: string;
  createdAt: string; // ISO, may be "" for very old rows without a parsable date
  dateTime: string;
  customer: string;
  phone: string;
  area: string;
  address: string;
  landmark: string;
  pincode: string;
  items: string;
  itemLines: { name: string; size?: string; qty: number; price?: number; total?: number }[];
  subtotal: number;
  deliveryFee: number;
  coldPackFee: number;
  pickupFee: number;
  /** "delivery" or "pickup" (orders saved before pickup existed are delivery). */
  fulfilment: "delivery" | "pickup";
  latestUtm: string;
  interestedArea: string;
  codFee: number;
  discount: number;
  total: number;
  paymentType: string;
  paymentId: string;
  paymentStatus: string;
  branch: string;
  branchId: string;
  assignmentMethod: string;
  assignmentNote: string;
  coupon: string;
  source: string;
  whatsappConsent: boolean;
  status: string;
  myShare: number;
  ownerShare: number;
  notes: string;
  version: number;
  updatedAt: string;
};

const s = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const n = (v: unknown) => (isNaN(Number(v)) || v === "" ? 0 : Number(v));

/** Parse ISO, or the en-IN "30/11/2026, 4:15:22 pm" format written by v1. */
function parseDate(iso: unknown, display: unknown): string {
  const a = s(iso);
  if (a && !isNaN(Date.parse(a))) return new Date(a).toISOString();
  const d = s(display);
  if (d && !isNaN(Date.parse(d)) && /T|Z/.test(d)) return new Date(d).toISOString();
  const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (m) {
    let h = Number(m[4]) % 12;
    if ((m[7] || "").toLowerCase() === "pm") h += 12;
    if (!m[7]) h = Number(m[4]);
    // en-IN strings are IST (UTC+5:30)
    const utc = Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]), h, Number(m[5]), Number(m[6] || 0)) - 330 * 60000;
    return new Date(utc).toISOString();
  }
  return "";
}

export function normalizeOrder(r: Record<string, unknown>): OrderRecord {
  let itemLines: OrderRecord["itemLines"] = [];
  try {
    const j = JSON.parse(s(r.itemsJson) || "[]");
    if (Array.isArray(j)) itemLines = j.map((x) => ({ name: s(x.name), size: s(x.size), qty: n(x.qty), price: n(x.price), total: n(x.total) }));
  } catch {
    /* fall back to text */
  }
  if (!itemLines.length && s(r.items)) {
    itemLines = s(r.items)
      .split(/,\s*/)
      .map((t) => {
        const m = t.match(/^(.*?)\s*x(\d+)$/);
        return { name: m ? m[1] : t, qty: m ? Number(m[2]) : 1 };
      });
  }
  const paymentType = s(r.paymentType);
  return {
    orderId: s(r.orderId),
    createdAt: parseDate(r.createdAt, r.dateTime),
    dateTime: s(r.dateTime),
    customer: s(r.customer),
    phone: s(r.phone).replace(/\D/g, "").slice(-10),
    area: s(r.area),
    address: s(r.address),
    landmark: s(r.landmark),
    pincode: s(r.pincode).replace(/\D/g, ""),
    items: s(r.items),
    itemLines,
    subtotal: n(r.subtotal),
    deliveryFee: n(r.deliveryFee),
    coldPackFee: n(r.coldPackFee),
    pickupFee: n(r.pickupFee),
    fulfilment: s(r.fulfilment) === "pickup" ? "pickup" : "delivery",
    latestUtm: s(r.latestUtm),
    interestedArea: s(r.interestedArea),
    codFee: n(r.codFee),
    discount: n(r.discount),
    total: n(r.total),
    paymentType,
    paymentId: s(r.paymentId),
    // v1 rows had no paymentStatus: only a verified Razorpay payment counts as paid.
    paymentStatus: s(r.paymentStatus) || (/paid/i.test(paymentType) ? "Paid online" : "Unpaid"),
    branch: s(r.branch),
    branchId: s(r.branchId),
    assignmentMethod: s(r.assignmentMethod) || "legacy",
    assignmentNote: s(r.assignmentNote),
    coupon: s(r.coupon),
    source: s(r.source),
    whatsappConsent: /^(yes|true)$/i.test(s(r.whatsappConsent)),
    status: s(r.status) || "New",
    myShare: n(r.myShare),
    ownerShare: n(r.ownerShare),
    notes: s(r.notes),
    version: n(r.version),
    updatedAt: s(r.updatedAt),
  };
}

export type Lead = { createdAt: string; phone: string; whatsappConsent: boolean; source: string; page: string; status: string };

export async function fetchOrders(): Promise<{ ok: true; orders: OrderRecord[] } | { ok: false; error: string }> {
  if (!sheetConfig().configured) return { ok: false, error: "setup" };
  const snap = await getSnapshot();
  if (snap && !snap.ok) return { ok: false, error: snap.error };
  let raw: Record<string, unknown>[];
  if (snap) raw = snap.data.orders || [];
  else {
    const r = await callSheet<{ orders: Record<string, unknown>[] }>("listOrders");
    if (!r.ok) return { ok: false, error: r.error };
    raw = r.orders || [];
  }
  const orders = raw.map(normalizeOrder).filter((o) => o.orderId);
  orders.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return { ok: true, orders };
}

export async function fetchLeads(): Promise<{ ok: true; leads: Lead[] } | { ok: false; error: string }> {
  if (!sheetConfig().configured) return { ok: false, error: "setup" };
  const r = await callSheet<{ leads: Record<string, unknown>[] }>("listLeads");
  if (!r.ok) return { ok: false, error: r.error };
  const leads = (r.leads || []).map((x) => ({
    createdAt: parseDate(x.createdAt, x.dateTime),
    phone: s(x.phone).replace(/\D/g, "").slice(-10),
    whatsappConsent: /^(yes|true)$/i.test(s(x.whatsappConsent)),
    source: s(x.source),
    page: s(x.page),
    status: s(x.status),
  }));
  leads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { ok: true, leads };
}

export type OrderFilter = { from?: string; to?: string; branch?: string; status?: string; q?: string };

/** Dates are IST calendar days (YYYY-MM-DD). */
export function filterOrders(orders: OrderRecord[], f: OrderFilter) {
  const start = f.from ? Date.parse(`${f.from}T00:00:00+05:30`) : -Infinity;
  const end = f.to ? Date.parse(`${f.to}T23:59:59.999+05:30`) : Infinity;
  const q = (f.q || "").trim().toLowerCase();
  const qDigits = q.replace(/\D/g, "");
  return orders.filter((o) => {
    if (f.from || f.to) {
      const t = Date.parse(o.createdAt);
      if (isNaN(t) || t < start || t > end) return false;
    }
    if (f.branch) {
      if (f.branch === "_unassigned" ? !!o.branchId : o.branchId !== f.branch && o.branch !== f.branch) return false;
    }
    if (f.status && o.status !== f.status) return false;
    if (q) {
      const hit =
        o.orderId.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        (qDigits.length >= 4 && o.phone.includes(qDigits));
      if (!hit) return false;
    }
    return true;
  });
}

export function summarize(orders: OrderRecord[]) {
  const live = orders.filter((o) => o.status !== "Cancelled");
  const sum = (xs: OrderRecord[], k: keyof OrderRecord) => xs.reduce((a, o) => a + (Number(o[k]) || 0), 0);
  const collected = live.filter((o) => COLLECTED_PAYMENT.includes(o.paymentStatus));
  return {
    count: orders.length,
    liveCount: live.length,
    orderValue: sum(live, "total"),
    collectedValue: sum(collected, "total"),
    collectedCount: collected.length,
    pending: orders.filter((o) => PENDING_STATUSES.includes(o.status)).length,
    delivered: orders.filter((o) => o.status === "Delivered").length,
    collected: orders.filter((o) => o.status === "Collected").length,
    pickupCount: live.filter((o) => o.fulfilment === "pickup").length,
    pickupValue: sum(live.filter((o) => o.fulfilment === "pickup"), "total"),
    deliveryCount: live.filter((o) => o.fulfilment !== "pickup").length,
    deliveryValue: sum(live.filter((o) => o.fulfilment !== "pickup"), "total"),
    cancelled: orders.length - live.length,
    myShare: sum(live, "myShare"),
    ownerShare: sum(live, "ownerShare"),
    itemsValue: sum(live, "subtotal"),
    fees: sum(live, "deliveryFee") + sum(live, "coldPackFee") + sum(live, "codFee"),
    discounts: sum(live, "discount"),
  };
}

// ── CSV ──────────────────────────────────────────────────────────────────────

/** Escape a CSV cell and neutralise spreadsheet formulas (=, +, -, @, tab, CR). */
export function csvCell(v: unknown) {
  let t = v === undefined || v === null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function toCsv(headers: string[], rows: unknown[][]) {
  return "﻿" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

// ── Validation ───────────────────────────────────────────────────────────────

export const BANNED_WORDS = /\b(fairness|whitening|cure[sd]?|guaranteed?)\b/i;

type V<T> = { ok: true; value: T } | { ok: false; error: string };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Image must be a file in /public/products or a https URL that actually returns an image. */
export async function validateImage(url: string): Promise<V<string>> {
  if (!url) return { ok: true, value: "" };
  if (/^\/products\/[A-Za-z0-9._-]+\.(jpe?g|png|webp|avif)$/i.test(url)) return { ok: true, value: url };
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { ok: false, error: "Image must be /products/<file>.jpg or a full https:// link." };
  }
  if (u.protocol !== "https:") return { ok: false, error: "Image links must start with https://" };
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname)) return { ok: false, error: "That image host is not allowed." };
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(u, { method: "GET", headers: { Range: "bytes=0-1023" }, signal: ctrl.signal, redirect: "follow", cache: "no-store" });
    clearTimeout(t);
    const ct = res.headers.get("content-type") || "";
    res.body?.cancel().catch(() => {});
    if (!res.ok && res.status !== 206) return { ok: false, error: `Image link returned HTTP ${res.status}.` };
    if (!ct.startsWith("image/")) return { ok: false, error: `That link is not an image (${ct || "unknown type"}). Use a direct image link.` };
  } catch {
    return { ok: false, error: "Could not load that image link. Check it opens in a browser." };
  }
  return { ok: true, value: u.toString() };
}

export async function validateProduct(raw: Record<string, unknown>): Promise<V<Product>> {
  const slug = text(raw.slug, 60).toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "Product id must be lowercase letters, numbers and dashes." };
  const name = text(raw.name, 60);
  if (name.length < 2) return { ok: false, error: `${slug}: name is required.` };
  const cats: Category[] = ["creams", "soaps", "face-washes", "combo-kits"];
  if (!cats.includes(raw.category as Category)) return { ok: false, error: `${name}: choose a category.` };
  let price: number | null = null;
  if (raw.price !== null && raw.price !== "" && raw.price !== undefined) {
    price = Number(raw.price);
    if (!Number.isInteger(price) || price < 1 || price > 100000) return { ok: false, error: `${name}: price must be a whole number of rupees (1–100000), or empty for TBA.` };
  }
  const short = text(raw.short, 160);
  const description = text(raw.description, 1200);
  const highlights = (Array.isArray(raw.highlights) ? raw.highlights : String(raw.highlights || "").split(/\n|\|/))
    .map((h) => text(h, 80))
    .filter(Boolean)
    .slice(0, 6);
  const badge = text(raw.badge, 24);
  const copy = [name, short, description, badge, ...highlights].join(" ");
  if (BANNED_WORDS.test(copy)) return { ok: false, error: `${name}: product text must not use the words fairness, whitening, cure or guaranteed.` };
  const img = await validateImage(text(raw.image, 500));
  if (!img.ok) return { ok: false, error: `${name}: ${img.error}` };
  const hidden = !!raw.hidden;
  if (!hidden && price === null && raw.status !== "on-request") return { ok: false, error: `${name}: set a price before showing it, mark it "Price on request", or keep it hidden.` };
  return {
    ok: true,
    value: {
      slug,
      name,
      category: raw.category as Category,
      price,
      size: text(raw.size, 20),
      short,
      description,
      highlights,
      image: img.value,
      status: raw.status === "coming-soon" || raw.status === "on-request" || raw.status === "out-of-stock" ? raw.status : "available",
      badge: badge || undefined,
      hidden,
    },
  };
}

export function validateBranch(raw: Record<string, unknown>): V<Branch> {
  const id = text(raw.id, 40).toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) return { ok: false, error: "Branch id must be lowercase letters, numbers and dashes." };
  const name = text(raw.name, 40);
  if (name.length < 2) return { ok: false, error: `${id}: name is required.` };
  const city: City = raw.city === "Nizamabad" ? "Nizamabad" : raw.city === "Hyderabad" ? "Hyderabad" : (null as never);
  if (!city) return { ok: false, error: `${name}: city must be Hyderabad or Nizamabad.` };
  const phones = (Array.isArray(raw.phones) ? raw.phones : String(raw.phones || "").split(/[,\s]+/))
    .map((p) => String(p).replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""))
    .filter(Boolean);
  const bad = phones.find((p) => !/^[6-9]\d{9}$/.test(p));
  if (bad) return { ok: false, error: `${name}: "${bad}" is not a valid 10-digit mobile number.` };
  const lat = raw.lat === "" || raw.lat === null || raw.lat === undefined ? null : Number(raw.lat);
  const lng = raw.lng === "" || raw.lng === null || raw.lng === undefined ? null : Number(raw.lng);
  if ((lat === null) !== (lng === null)) return { ok: false, error: `${name}: enter both latitude and longitude, or neither.` };
  if (lat !== null && lng !== null) {
    if (!isValidCoords({ lat, lng })) return { ok: false, error: `${name}: coordinates are not valid numbers.` };
    if (!inCity({ lat, lng }, city)) {
      const b = cityBounds[city];
      return { ok: false, error: `${name}: ${lat}, ${lng} is outside ${city} (expected lat ${b.minLat}–${b.maxLat}, lng ${b.minLng}–${b.maxLng}). Check the pin, or that latitude and longitude are not swapped.` };
    }
  }
  const coordsVerified = !!raw.coordsVerified && lat !== null;
  const mapsUrl = text(raw.mapsUrl, 500);
  if (mapsUrl && !/^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(mapsUrl))
    return { ok: false, error: `${name}: Maps link must be a Google Maps link (https://maps.app.goo.gl/… or https://www.google.com/maps/…).` };
  return {
    ok: true,
    value: {
      id,
      name,
      isHeadOffice: !!raw.isHeadOffice,
      phones,
      address: text(raw.address, 300),
      city,
      lat,
      lng,
      coordsVerified,
      mapsUrl,
      active: raw.active !== false,
    },
  };
}

export function validateCoverage(
  items: { pincode: unknown; branchId: unknown; note?: unknown }[],
  store: Pick<StoreData, "branches" | "settings">,
): V<{ pincode: string; branchId: string; note: string }[]> {
  const seen = new Set<string>();
  const out: { pincode: string; branchId: string; note: string }[] = [];
  for (const it of items) {
    const pin = String(it.pincode || "").replace(/\D/g, "");
    if (!/^\d{6}$/.test(pin)) return { ok: false, error: `"${it.pincode}" is not a 6-digit pincode.` };
    if (seen.has(pin)) return { ok: false, error: `Pincode ${pin} is listed twice.` };
    seen.add(pin);
    const b = store.branches.find((x) => x.id === it.branchId);
    if (!b) return { ok: false, error: `Pincode ${pin}: choose a branch.` };
    // Zone ignoring coverage, so a mapping can't move a pincode into another city.
    const zone = zoneForPincode(pin, store.settings, {}, store.branches);
    if (zone && zone !== b.city) return { ok: false, error: `Pincode ${pin} is in the ${zone} zone and cannot be served by ${b.name} (${b.city}).` };
    if (!zone) return { ok: false, error: `Pincode ${pin} is outside the Hyderabad and Nizamabad zones. Add it to a zone in Delivery settings first.` };
    out.push({ pincode: pin, branchId: b.id, note: text(it.note, 120) });
  }
  return { ok: true, value: out.sort((a, b) => a.pincode.localeCompare(b.pincode)) };
}

export function validateSettings(raw: Record<string, unknown>): V<DeliverySettings> {
  const int = (k: string, min: number, max: number) => {
    const v = Number(raw[k]);
    return Number.isInteger(v) && v >= min && v <= max ? v : null;
  };
  const checks: [keyof DeliverySettings, number, number, string][] = [
    ["deliveryFee", 0, 1000, "Delivery fee"],
    ["coldPackFee", 0, 500, "Cold-pack fee"],
    ["cutoffHour", 0, 23, "Cut-off hour"],
    ["etaMinHours", 0, 24, "Minimum delivery hours"],
    ["etaMaxHours", 1, 48, "Maximum delivery hours"],
    ["maxDistanceKm", 1, 100, "Delivery radius"],
    ["codFee", 0, 1000, "COD fee"],
    ["hyderabadPinFrom", 100000, 999999, "Hyderabad range start"],
    ["hyderabadPinTo", 100000, 999999, "Hyderabad range end"],
  ];
  const out: Record<string, unknown> = {};
  for (const [k, min, max, label] of checks) {
    const v = int(k, min, max);
    if (v === null) return { ok: false, error: `${label} must be a whole number between ${min} and ${max}.` };
    out[k] = v;
  }
  if ((out.etaMinHours as number) > (out.etaMaxHours as number)) return { ok: false, error: "Minimum delivery hours cannot exceed the maximum." };
  if ((out.hyderabadPinFrom as number) > (out.hyderabadPinTo as number)) return { ok: false, error: "Hyderabad range start must be before the end." };
  const pins = (v: unknown, label: string): string[] | string => {
    const a = (Array.isArray(v) ? v : String(v || "").split(/[,\s]+/)).map((x) => String(x).trim()).filter(Boolean);
    const bad = a.find((p) => !/^\d{6}$/.test(p));
    return bad ? `${label}: "${bad}" is not a 6-digit pincode.` : Array.from(new Set(a));
  };
  const extra = pins(raw.extraHyderabadPincodes, "Extra Hyderabad pincodes");
  if (typeof extra === "string") return { ok: false, error: extra };
  const niz = pins(raw.nizamabadPincodes, "Nizamabad pincodes");
  if (typeof niz === "string") return { ok: false, error: niz };
  const overlap = extra.find((p) => niz.includes(p));
  if (overlap) return { ok: false, error: `Pincode ${overlap} cannot be in both Hyderabad and Nizamabad.` };
  const cp = parseCoupons(raw.coupons);
  if (cp.error) return { ok: false, error: cp.error };
  return {
    ok: true,
    value: { ...(out as unknown as DeliverySettings), codEnabled: !!raw.codEnabled, extraHyderabadPincodes: extra, nizamabadPincodes: niz, coupons: cp.coupons },
  };
}

export const shareBasis = `Recorded at order time as ${Math.round(site.revenueSplit.myShare * 100)}% / ${Math.round(
  site.revenueSplit.ownerShare * 100,
)}% of the order total (items + delivery fee + cold-pack fee + COD fee − coupon discount), rounded to the nearest rupee. Cancelled orders are excluded from totals. These are recorded figures, not money transferred.`;

/** Rows for the Sheet (arrays → strings). */
export const productRow = (p: Product) => ({ ...p, highlights: p.highlights.join(" | "), badge: p.badge || "", hidden: !!p.hidden });
export const branchRow = (b: Branch) => ({ ...b, phones: b.phones.join(", "), lat: b.lat ?? "", lng: b.lng ?? "" });
