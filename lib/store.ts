import "server-only";
import { unstable_cache, revalidatePath, revalidateTag } from "next/cache";
import { defaultProducts, type Product, type Category } from "@/data/products";
import { defaultBranches, type Branch } from "@/data/branches";
import { defaultCoverage, defaultSettings } from "@/data/delivery";
import { callSheet, sheetConfig } from "./sheet";
import { getSnapshot, refreshCrm } from "./snapshot";
import type { DeliverySettings, StoreData, StoreSource } from "./types";

/**
 * Loads products, branches, coverage and settings.
 * Source of truth: the Google Sheet when connected and populated; otherwise the
 * code defaults in /data. Cached for 60 s and refreshed immediately on admin saves.
 */

export const STORE_TAG = "store";

const bool = (v: unknown, d = false) =>
  v === undefined || v === null || v === "" ? d : v === true || String(v).toUpperCase() === "TRUE";
const num = (v: unknown): number | null => (v === "" || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const list = (v: unknown, sep: RegExp) => str(v).split(sep).map((x) => x.trim()).filter(Boolean);

function normProduct(r: Record<string, unknown>): Product | null {
  const slug = str(r.slug).trim();
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return null;
  const cats: Category[] = ["creams", "soaps", "face-washes", "combo-kits"];
  return {
    slug,
    name: str(r.name) || slug,
    category: (cats.includes(r.category as Category) ? r.category : "creams") as Category,
    price: num(r.price),
    size: str(r.size),
    short: str(r.short),
    description: str(r.description),
    highlights: list(r.highlights, /\s*\|\s*|\n/),
    image: str(r.image),
    status: r.status === "coming-soon" ? "coming-soon" : "available",
    badge: str(r.badge) || undefined,
    hidden: bool(r.hidden),
  };
}

function normBranch(r: Record<string, unknown>): Branch | null {
  const id = str(r.id).trim();
  if (!/^[a-z0-9-]{2,40}$/.test(id)) return null;
  return {
    id,
    name: str(r.name) || id,
    isHeadOffice: bool(r.isHeadOffice),
    phones: list(r.phones, /[,\s]+/).map((p) => p.replace(/\D/g, "")).filter((p) => p.length === 10),
    address: str(r.address),
    city: r.city === "Nizamabad" ? "Nizamabad" : "Hyderabad",
    lat: num(r.lat),
    lng: num(r.lng),
    coordsVerified: bool(r.coordsVerified),
    mapsUrl: str(r.mapsUrl),
    active: bool(r.active, true),
  };
}

export function normSettings(raw: Record<string, unknown>): DeliverySettings {
  const s = { ...defaultSettings };
  const n = (k: keyof DeliverySettings) => {
    const v = num(raw[k]);
    if (v !== null) (s as Record<string, unknown>)[k] = v;
  };
  (["deliveryFee", "coldPackFee", "cutoffHour", "etaMinHours", "etaMaxHours", "maxDistanceKm", "codFee", "hyderabadPinFrom", "hyderabadPinTo"] as const).forEach(n);
  if (raw.codEnabled !== undefined && raw.codEnabled !== "") s.codEnabled = bool(raw.codEnabled);
  const arr = (v: unknown) => {
    try {
      const a = typeof v === "string" && v.startsWith("[") ? JSON.parse(v) : list(v, /[,\s]+/);
      return (a as unknown[]).map(String).filter((p) => /^\d{6}$/.test(p));
    } catch {
      return [];
    }
  };
  if (raw.extraHyderabadPincodes !== undefined) s.extraHyderabadPincodes = arr(raw.extraHyderabadPincodes);
  if (raw.nizamabadPincodes !== undefined) s.nizamabadPincodes = arr(raw.nizamabadPincodes);
  return s;
}

export const defaultStore: StoreData = {
  products: defaultProducts,
  branches: defaultBranches,
  coverage: defaultCoverage,
  settings: defaultSettings,
};

type Loaded = StoreData & StoreSource & { sections: { products: boolean; branches: boolean; coverage: boolean; settings: boolean } };

/** Uncached read straight from the Sheet (admin uses this). */
export async function loadStoreFresh(): Promise<Loaded> {
  const none = { products: false, branches: false, coverage: false, settings: false };
  if (!sheetConfig().configured) return { ...defaultStore, source: "defaults", sections: none };
  const r = await callSheet<{
    products: Record<string, unknown>[];
    branches: Record<string, unknown>[];
    coverage: Record<string, unknown>[];
    settings: Record<string, unknown>;
    revs: Record<string, number>;
  }>("getStore");
  if (!r.ok) return { ...defaultStore, source: "defaults", error: r.error, sections: none };
  return storeFromRaw(r);
}

export type RawStore = {
  products: Record<string, unknown>[];
  branches: Record<string, unknown>[];
  coverage: Record<string, unknown>[];
  settings: Record<string, unknown>;
  revs: Record<string, number>;
};

/** Normalise the Sheet's store tabs (shared by getStore and the getAll snapshot). */
export function storeFromRaw(r: RawStore): Loaded {
  const products = (r.products || []).map(normProduct).filter(Boolean) as Product[];
  const branches = (r.branches || []).map(normBranch).filter(Boolean) as Branch[];
  const coverage: Record<string, string> = {};
  for (const c of r.coverage || []) {
    const pin = str(c.pincode).replace(/\D/g, "");
    if (/^\d{6}$/.test(pin) && str(c.branchId)) coverage[pin] = str(c.branchId);
  }
  const hasSettings = Object.keys(r.settings || {}).length > 0;
  // Coverage counts as managed in the Sheet once it has rows or has ever been saved
  // (an owner may deliberately save an empty list).
  const hasCoverage = (r.coverage || []).length > 0 || (r.revs?.coverage ?? 0) > 0;
  // Each section falls back to code defaults until it has been copied into the Sheet.
  return {
    products: products.length ? products : defaultProducts,
    branches: branches.length ? branches : defaultBranches,
    coverage: hasCoverage ? coverage : defaultCoverage,
    settings: hasSettings ? normSettings(r.settings) : defaultSettings,
    source: "sheet",
    revs: r.revs,
    sections: { products: products.length > 0, branches: branches.length > 0, coverage: hasCoverage, settings: hasSettings },
  };
}

const cached = unstable_cache(
  async () => {
    const s = await loadStoreFresh();
    return { products: s.products, branches: s.branches, coverage: s.coverage, settings: s.settings, source: s.source, error: s.error };
  },
  ["store-v2"],
  { revalidate: 60, tags: [STORE_TAG] },
);

/** Cached store for storefront pages and checkout. */
export async function getStore(): Promise<StoreData & StoreSource> {
  try {
    return await cached();
  } catch {
    return { ...defaultStore, source: "defaults", error: "Store load failed" };
  }
}

/** For admin pages: store data from the shared 15-second snapshot (falls back to a direct read). */
export async function loadStoreForPage(): Promise<Loaded> {
  const snap = await getSnapshot();
  if (snap && snap.ok) return storeFromRaw(snap.data.store);
  return loadStoreFresh();
}

/** After an admin save: drop cached store data and every rendered storefront page. */
export function refreshStore() {
  revalidateTag(STORE_TAG);
  refreshCrm();
  revalidatePath("/", "layout");
}
