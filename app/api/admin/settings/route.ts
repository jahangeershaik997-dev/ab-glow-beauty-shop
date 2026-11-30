import { requireAdmin } from "@/lib/admin-guard";
import { jsonNoStore, sheetFailure, storageMissing } from "@/lib/admin-api";
import { validateSettings } from "@/lib/admin-data";
import { callSheet } from "@/lib/sheet";
import { refreshStore } from "@/lib/store";

export async function PUT(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const body = (await req.json().catch(() => null)) as { values?: Record<string, unknown>; expectedRev?: number } | null;
  if (!body?.values) return jsonNoStore({ error: "No settings sent." }, 400);
  const v = validateSettings(body.values);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  const r = await callSheet<{ rev: number }>("saveSettings", { values: v.value, expectedRev: Number(body.expectedRev) || 0, actor: g.session.name });
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshStore();
  return jsonNoStore({ ok: true, rev: (r as { rev: number }).rev });
}
