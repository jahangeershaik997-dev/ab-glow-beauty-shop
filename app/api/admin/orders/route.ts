import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, storageMissing } from "@/lib/admin-api";
import { fetchOrders, filterOrders } from "@/lib/admin-data";
import { canSeeOrder, scopeOf } from "@/lib/scope";

export async function GET(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const u = new URL(req.url);
  const r = await fetchOrders();
  if (!r.ok) return jsonNoStore({ error: r.error }, 502);
  const f = Object.fromEntries(["from", "to", "branch", "status", "q"].map((k) => [k, u.searchParams.get(k) || undefined]));
  const sc = scopeOf(g.session);
  return jsonNoStore({ ok: true, orders: filterOrders(r.orders.filter((o) => canSeeOrder(o, sc)), f) });
}
