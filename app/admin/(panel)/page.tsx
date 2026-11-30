import Link from "next/link";
import { Suspense } from "react";
import { fetchOrders, filterOrders, summarize, COLLECTED_PAYMENT } from "@/lib/admin-data";
import { sheetConfig } from "@/lib/sheet";
import { loadStoreFresh } from "@/lib/store";
import { branchIssues } from "@/data/branches";
import { inr } from "@/lib/format";
import { Filters } from "@/components/admin/Filters";
import { Badge, Card, Empty, PageTitle, SetupRequired, SheetError, Stat, statusTone } from "@/components/admin/ui";

type SP = Promise<Record<string, string | undefined>>;

export default async function Overview({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const store = await loadStoreFresh();
  const branches = store.branches.map((b) => ({ id: b.id, name: b.name }));
  const incomplete = store.branches.filter((b) => b.active && branchIssues(b).length);
  const unmappedInfo = Object.keys(store.coverage).length;

  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Overview" />
        <SetupRequired />
      </>
    );

  const r = await fetchOrders();
  return (
    <>
      <PageTitle title="Overview" sub="Recorded orders from the Google Sheet. Cancelled orders are excluded from values." />
      <Suspense>
        <Filters branches={branches} />
      </Suspense>
      {!r.ok ? (
        <SheetError error={r.error} />
      ) : (
        (() => {
          const orders = filterOrders(r.orders, sp);
          const s = summarize(orders);
          if (!r.orders.length)
            return (
              <Empty title="No orders yet">
                When customers place orders (COD, online or WhatsApp), they appear here. Nothing is shown until real orders exist.
              </Empty>
            );
          return (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Recorded order value" value={inr(s.orderValue)} hint={`${s.liveCount} orders, excl. cancelled`} />
                <Stat label="Money collected" value={inr(s.collectedValue)} hint={`${s.collectedCount} orders marked ${COLLECTED_PAYMENT.join(" / ")}`} />
                <Stat label="Pending orders" value={String(s.pending)} hint="New, Accepted, Packed, Dispatched" />
                <Stat label="Delivered" value={String(s.delivered)} hint={s.cancelled ? `${s.cancelled} cancelled` : undefined} />
              </div>
              <p className="mt-3 text-xs text-muted">
                Order value is what customers were charged at checkout. Money collected counts only orders whose payment status is
                &ldquo;Paid online&rdquo; (verified Razorpay) or &ldquo;Collected&rdquo; (marked by you). Delivered does not mean paid.
              </p>
              <h2 className="mt-8 font-serif text-2xl">Latest orders</h2>
              <div className="mt-3 space-y-2">
                {orders.slice(0, 8).map((o) => (
                  <Link key={o.orderId} href={`/admin/orders/${encodeURIComponent(o.orderId)}`} className="block rounded-lg border border-white/10 bg-ink2 p-3 hover:border-gold/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm text-gold">{o.orderId}</span>
                      <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                    </div>
                    <div className="mt-1 flex justify-between text-sm text-cream/80">
                      <span>{o.customer} · {o.branch || "To confirm"}</span>
                      <span className="tabular-nums">{inr(o.total)}</span>
                    </div>
                  </Link>
                ))}
                {!orders.length && <Empty title="No orders match these filters" />}
              </div>
            </>
          );
        })()
      )}
      <div className="mt-8 grid gap-3 md:grid-cols-2">
        <Card>
          <p className="text-sm font-medium">Store locations</p>
          {incomplete.length ? (
            <p className="mt-1 text-sm text-cream/75">
              {incomplete.length} of {store.branches.filter((b) => b.active).length} branches have incomplete location details, so
              &ldquo;Use my location&rdquo; cannot pick a nearest store yet. <Link href="/admin/branches" className="text-gold underline">Fix in Branches</Link>
            </p>
          ) : (
            <p className="mt-1 text-sm text-cream/75">All active branches have verified locations.</p>
          )}
        </Card>
        <Card>
          <p className="text-sm font-medium">Delivery coverage</p>
          <p className="mt-1 text-sm text-cream/75">
            {unmappedInfo} pincodes have a serving branch. Other pincodes in Hyderabad and Nizamabad ask customers to contact you.{" "}
            <Link href="/admin/branches#coverage" className="text-gold underline">Manage coverage</Link>
          </p>
        </Card>
      </div>
    </>
  );
}
