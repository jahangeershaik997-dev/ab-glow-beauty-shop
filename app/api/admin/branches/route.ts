import { requireAdmin } from "@/lib/admin-guard";
import { jsonNoStore, sheetFailure, storageMissing } from "@/lib/admin-api";
import { branchRow, validateBranch } from "@/lib/admin-data";
import { callSheet } from "@/lib/sheet";
import { refreshStore } from "@/lib/store";

export async function PUT(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const body = (await req.json().catch(() => null)) as { items?: Record<string, unknown>[]; expectedRev?: number } | null;
  if (!body || !Array.isArray(body.items) || !body.items.length || body.items.length > 50) return jsonNoStore({ error: "No branches sent." }, 400);
  const ids = new Set<string>();
  const valid = [];
  for (const raw of body.items) {
    const v = validateBranch(raw);
    if (!v.ok) return jsonNoStore({ error: v.error }, 400);
    if (ids.has(v.value.id)) return jsonNoStore({ error: `Duplicate branch id ${v.value.id}.` }, 400);
    ids.add(v.value.id);
    valid.push(branchRow(v.value));
  }
  const r = await callSheet<{ rev: number }>("saveBranches", { items: valid, expectedRev: Number(body.expectedRev) || 0, actor: g.session.name });
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshStore();
  return jsonNoStore({ ok: true, rev: (r as { rev: number }).rev });
}
