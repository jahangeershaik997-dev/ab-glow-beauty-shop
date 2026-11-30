import { getStaffSession } from "@/lib/admin-guard";
import { Suspense } from "react";
import { fetchOrders, filterOrders, shareBasis, summarize } from "@/lib/admin-data";
import { byBranch } from "@/lib/admin-reports";
import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { inr } from "@/lib/format";
import { Filters } from "@/components/admin/Filters";
import { Card, Empty, NoAccess, PageTitle, SetupRequired, SheetError, Stat } from "@/components/admin/ui";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if ((await getStaffSession())?.role !== "owner") return <NoAccess />;
  const sp = await searchParams;
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Reports" />
        <SetupRequired />
      </>
    );
  const [store, r] = await Promise.all([loadStoreForPage(), fetchOrders()]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageTitle title="Reports">
        <a className="btn-outline min-h-[40px] px-4 text-sm" href={`/api/admin/export?type=orders${qs ? "&" + qs : ""}`}>Export orders CSV</a>
      </PageTitle>
      <Suspense>
        <Filters branches={store.branches} />
      </Suspense>
      {!r.ok ? (
        <SheetError error={r.error} />
      ) : (
        (() => {
          const orders = filterOrders(r.orders, sp);
          if (!orders.length) return <Empty title="No orders in this period" />;
          const s = summarize(orders);
          return (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Order value" value={inr(s.orderValue)} hint={`${s.liveCount} orders`} />
                <Stat label="Money collected" value={inr(s.collectedValue)} hint="Paid online or marked Collected" />
                <Stat label="Your share (30%)" value={inr(s.myShare)} />
                <Stat label="Owner share (70%)" value={inr(s.ownerShare)} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Delivery orders" value={String(s.deliveryCount)} hint={inr(s.deliveryValue)} />
                <Stat label="Pickup orders" value={String(s.pickupCount)} hint={inr(s.pickupValue)} />
                <Stat label="Delivered" value={String(s.delivered)} />
                <Stat label="Collected (pickup)" value={String(s.collected)} />
              </div>
              <Card className="mt-3 text-xs leading-relaxed text-cream/75">
                <strong className="text-cream">How shares are calculated:</strong> {shareBasis} The shares are on order value, not
                on money collected. Items {inr(s.itemsValue)} + fees {inr(s.fees)} − discounts {inr(s.discounts)} = {inr(s.orderValue)}.
              </Card>
              <h2 className="mb-3 mt-8 font-serif text-2xl">By branch</h2>
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-ink2 text-left text-xs uppercase tracking-wider text-muted">
                    <tr>{["Branch", "Orders", "Pending", "Delivered", "Cancelled", "Order value", "Your share", "Owner share"].map((h) => <th key={h} className="px-3 py-2.5 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 tabular-nums">
                    {byBranch(orders).map((b) => (
                      <tr key={b.branch}>
                        <td className="px-3 py-2.5">{b.branch}</td>
                        <td className="px-3 py-2.5">{b.count}</td>
                        <td className="px-3 py-2.5">{b.pending}</td>
                        <td className="px-3 py-2.5">{b.delivered}</td>
                        <td className="px-3 py-2.5">{b.cancelled}</td>
                        <td className="px-3 py-2.5">{inr(b.value)}</td>
                        <td className="px-3 py-2.5">{inr(b.myShare)}</td>
                        <td className="px-3 py-2.5">{inr(b.ownerShare)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted">No money is transferred by this dashboard. Figures are for record-keeping.</p>
            </>
          );
        })()
      )}
    </>
  );
}
