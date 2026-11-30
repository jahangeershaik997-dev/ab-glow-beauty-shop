import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, sheetFailure, storageMissing } from "@/lib/admin-api";
import { callSheet } from "@/lib/sheet";
import { refreshCrm } from "@/lib/snapshot";

/** Owner only: turn website sign-ups saved before the CRM existed into enquiries (no duplicates). */
export async function POST(req: Request) {
  const g = await requireStaff(req, ["owner"]);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const r = await callSheet<{ imported: number }>("importLeads", { actor: g.session.name });
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshCrm();
  return jsonNoStore({ ok: true, imported: (r as { imported: number }).imported });
}
