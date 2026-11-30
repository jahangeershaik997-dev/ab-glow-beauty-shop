import { requireAdmin } from "@/lib/admin-guard";
import { jsonNoStore, sheetFailure, storageMissing } from "@/lib/admin-api";
import { validateCoverage } from "@/lib/admin-data";
import { callSheet } from "@/lib/sheet";
import { loadStoreFresh, refreshStore } from "@/lib/store";

export async function PUT(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const body = (await req.json().catch(() => null)) as { items?: { pincode: unknown; branchId: unknown; note?: unknown }[]; expectedRev?: number } | null;
  if (!body || !Array.isArray(body.items) || body.items.length > 2000) return jsonNoStore({ error: "Invalid coverage list." }, 400);
  // Validate against the branches and zones currently saved, not what the browser claims.
  const store = await loadStoreFresh();
  if (store.error) return jsonNoStore({ error: `Not saved: could not read current data (${store.error}).` }, 502);
  const v = validateCoverage(body.items, store);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  const r = await callSheet<{ rev: number }>("saveCoverage", { items: v.value, expectedRev: Number(body.expectedRev) || 0, actor: g.session.name });
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshStore();
  return jsonNoStore({ ok: true, rev: (r as { rev: number }).rev, count: v.value.length });
}
