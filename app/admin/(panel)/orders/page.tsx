import Link from "next/link";
import { scopedLists, assignableFor } from "@/lib/scope-data";
import { getStaffSession as _gss } from "@/lib/admin-guard";

import { Suspense } from "react";
import { fetchOrders, filterOrders, ORDER_STATUSES } from "@/lib/admin-data";
import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { inr } from "@/lib/format";
import { Filters } from "@/components/admin/Filters";
import { Badge, Empty, PageTitle, SetupRequired, SheetError, statusTone } from "@/components/admin/ui";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Orders" />
        <SetupRequired />
      </>
    );
  const session = (await _gss())!;
  const [store, r] = await Promise.all([loadStoreForPage(), scopedLists(session).then((x) => x.o)]);
  const branchOpts = session.role === "owner" ? store.branches : store.branches.filter((b) => b.id === session.branchId);
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageTitle title="Orders">
        <a href={`/api/admin/export?type=orders${qs ? "&" + qs : ""}`} className="btn-outline min-h-[40px] px-4 text-sm">Export CSV</a>
      </PageTitle>
      <Suspense>
        <Filters branches={branchOpts} showStatus showSearch statuses={ORDER_STATUSES} />
      </Suspense>
      {!r.ok ? (
        <SheetError error={r.error} />
      ) : !r.orders.length ? (
        <Empty title="No orders yet">Orders placed on the website will appear here.</Empty>
      ) : (
        (() => {
          const list = filterOrders(r.orders, sp);
          if (!list.length) return <Empty title="No orders match" />;
          return (
            <>
              <p className="mb-3 text-xs text-muted">
                {list.length} order{list.length === 1 ? "" : "s"} shown · {r.orders.length} in total. Order numbers are AB + delivery pincode + running number for that pincode (e.g. AB500085-01).
              </p>
              {/* Cards on mobile, table on desktop */}
              <div className="space-y-2 md:hidden">
                {list.map((o) => (
                  <Link key={o.orderId} href={`/admin/orders/${encodeURIComponent(o.orderId)}`} className="block rounded-lg border border-white/10 bg-ink2 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm text-gold">{o.orderId}</span>
                      <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm">{o.customer} · {o.phone}</p>
                    <div className="mt-1 flex justify-between text-xs text-muted">
                      <span>{o.branch || "To confirm"} · {o.paymentStatus}</span>
                      <span className="text-sm text-cream tabular-nums">{inr(o.total)}</span>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="hidden overflow-x-auto rounded-xl border border-white/10 md:block">
                <table className="w-full text-sm">
                  <thead className="bg-ink2 text-left text-xs uppercase tracking-wider text-muted">
                    <tr>
                      {["Order", "Date", "Customer", "Branch", "Payment", "Total", "Status"].map((h) => <th key={h} className="px-3 py-2.5 font-medium">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {list.map((o) => (
                      <tr key={o.orderId} className="hover:bg-white/[0.03]">
                        <td className="px-3 py-2.5"><Link className="font-mono text-gold hover:underline" href={`/admin/orders/${encodeURIComponent(o.orderId)}`}>{o.orderId}</Link></td>
                        <td className="px-3 py-2.5 text-cream/70">{o.createdAt ? new Date(o.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : o.dateTime}</td>
                        <td className="px-3 py-2.5">{o.customer}<div className="text-xs text-muted">{o.phone}</div></td>
                        <td className="px-3 py-2.5">{o.branch || <span className="text-gold">To confirm</span>}</td>
                        <td className="px-3 py-2.5 text-cream/80">{o.paymentType}<div className="text-xs text-muted">{o.paymentStatus}</div></td>
                        <td className="px-3 py-2.5 tabular-nums">{inr(o.total)}</td>
                        <td className="px-3 py-2.5"><Badge tone={statusTone(o.status)}>{o.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          );
        })()
      )}
    </>
  );
}
