import { requireAdmin } from "@/lib/admin-guard";
import { jsonNoStore, sheetFailure, storageMissing } from "@/lib/admin-api";
import { branchRow, productRow } from "@/lib/admin-data";
import { defaultProducts } from "@/data/products";
import { defaultBranches } from "@/data/branches";
import { defaultCoverage, defaultSettings } from "@/data/delivery";
import { callSheet } from "@/lib/sheet";
import { loadStoreFresh, refreshStore } from "@/lib/store";

/**
 * Copies the code defaults into Sheet sections that are still empty.
 * Never overwrites a section that already has data.
 */
export async function POST(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const cur = await loadStoreFresh();
  if (cur.error) return jsonNoStore({ error: `Not saved: ${cur.error}` }, 502);
  const done: string[] = [];
  const revs = cur.revs || {};
  const steps: [boolean, string, Record<string, unknown>, string][] = [
    [!cur.sections.products, "saveProducts", { items: defaultProducts.map(productRow), expectedRev: revs.products ?? 0 }, "products"],
    [!cur.sections.branches, "saveBranches", { items: defaultBranches.map(branchRow), expectedRev: revs.branches ?? 0 }, "branches"],
    [!cur.sections.coverage, "saveCoverage", { items: Object.entries(defaultCoverage).map(([pincode, branchId]) => ({ pincode, branchId, note: "Code default" })), expectedRev: revs.coverage ?? 0 }, "coverage"],
    [!cur.sections.settings, "saveSettings", { values: defaultSettings, expectedRev: revs.settings ?? 0 }, "settings"],
  ];
  for (const [needed, action, payload, label] of steps) {
    if (!needed) continue;
    const r = await callSheet(action, { ...payload, actor: "owner (copy defaults)" });
    const fail = sheetFailure(r);
    if (fail) {
      refreshStore();
      return jsonNoStore({ error: `Copied ${done.join(", ") || "nothing"}; failed on ${label}: ${r.ok ? "" : r.error}` }, 502);
    }
    done.push(label);
  }
  refreshStore();
  return jsonNoStore({ ok: true, copied: done });
}
