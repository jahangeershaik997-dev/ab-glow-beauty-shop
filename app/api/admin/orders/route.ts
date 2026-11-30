import { requireAdmin } from "@/lib/admin-guard";
import { jsonNoStore, storageMissing } from "@/lib/admin-api";
import { fetchOrders, filterOrders } from "@/lib/admin-data";

export async function GET(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const u = new URL(req.url);
  const r = await fetchOrders();
  if (!r.ok) return jsonNoStore({ error: r.error }, 502);
  const f = Object.fromEntries(["from", "to", "branch", "status", "q"].map((k) => [k, u.searchParams.get(k) || undefined]));
  return jsonNoStore({ ok: true, orders: filterOrders(r.orders, f) });
}
