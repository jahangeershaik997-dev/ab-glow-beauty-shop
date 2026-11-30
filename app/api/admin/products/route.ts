import { requireAdmin } from "@/lib/admin-guard";
import { jsonNoStore, sheetFailure, storageMissing } from "@/lib/admin-api";
import { productRow, validateProduct } from "@/lib/admin-data";
import { callSheet } from "@/lib/sheet";
import { refreshStore } from "@/lib/store";

export async function PUT(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const body = (await req.json().catch(() => null)) as { items?: Record<string, unknown>[]; expectedRev?: number } | null;
  if (!body || !Array.isArray(body.items) || !body.items.length || body.items.length > 200) return jsonNoStore({ error: "No products sent." }, 400);
  const slugs = new Set<string>();
  const valid = [];
  for (const raw of body.items) {
    const v = await validateProduct(raw);
    if (!v.ok) return jsonNoStore({ error: v.error }, 400);
    if (slugs.has(v.value.slug)) return jsonNoStore({ error: `Duplicate product id ${v.value.slug}.` }, 400);
    slugs.add(v.value.slug);
    valid.push(productRow(v.value));
  }
  const r = await callSheet<{ rev: number }>("saveProducts", { items: valid, expectedRev: Number(body.expectedRev) || 0, actor: g.session.name });
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshStore();
  return jsonNoStore({ ok: true, rev: (r as { rev: number }).rev });
}
