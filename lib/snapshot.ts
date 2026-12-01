import "server-only";
import { unstable_cache, revalidateTag } from "next/cache";
import { callSheet, sheetConfig } from "./sheet";

/**
 * One request to the Sheet returns everything the CRM pages need (Apps Script v3.2 "getAll").
 * Cached for 2 minutes so moving between pages is instant; every save (CRM edits, website
 * orders and enquiries) calls refreshCrm()
 * so nobody sees stale data after an edit. With an older script, callers fall back to
 * the individual list calls.
 */
export const CRM_TAG = "crm";

export type Snapshot = {
  orders: Record<string, unknown>[];
  customers: Record<string, unknown>[];
  enquiries: Record<string, unknown>[];
  followUps: Record<string, unknown>[];
  staff: Record<string, unknown>[];
  store: {
    products: Record<string, unknown>[];
    branches: Record<string, unknown>[];
    coverage: Record<string, unknown>[];
    settings: Record<string, unknown>;
    pickupPoints?: Record<string, unknown>[];
    revs: Record<string, number>;
  };
};

class Unsupported extends Error {}

/** Remember an older script for 5 minutes so we don't re-ask on every list. */
let unsupportedUntil = 0;

const cached = unstable_cache(
  async (): Promise<Snapshot> => {
    const r = await callSheet<Snapshot>("getAll", {}, { timeoutMs: 25000 });
    if (!r.ok) {
      if (/Unknown action/i.test(r.error)) throw new Unsupported(r.error);
      throw new Error(r.error); // thrown results are not cached
    }
    return { orders: r.orders, customers: r.customers, enquiries: r.enquiries, followUps: r.followUps, staff: r.staff, store: r.store };
  },
  ["crm-snapshot-v1"],
  { revalidate: 120, tags: [CRM_TAG] },
);

/** null = this Sheet's script is older than v3.2 (use per-list calls). */
export async function getSnapshot(): Promise<{ ok: true; data: Snapshot } | { ok: false; error: string } | null> {
  if (!sheetConfig().configured) return { ok: false, error: "setup" };
  if (Date.now() < unsupportedUntil) return null;
  try {
    return { ok: true, data: await cached() };
  } catch (e) {
    if (e instanceof Unsupported || (e instanceof Error && /Unknown action/i.test(e.message))) {
      unsupportedUntil = Date.now() + 5 * 60 * 1000;
      return null;
    }
    return { ok: false, error: e instanceof Error ? e.message : "Could not load data" };
  }
}

/** Call after every successful write. */
export function refreshCrm() {
  try {
    revalidateTag(CRM_TAG);
  } catch {
    /* outside a request scope */
  }
}
