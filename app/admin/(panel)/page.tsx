import Link from "next/link";
import { scopedLists } from "@/lib/scope-data";
import { Suspense } from "react";
import { fetchOrders, filterOrders, COLLECTED_PAYMENT, PENDING_STATUSES } from "@/lib/admin-data";
import { fetchEnquiries, fetchFollowUps, followUpBucket } from "@/lib/crm";
import { getStaffSession } from "@/lib/admin-guard";
import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { branchIssues } from "@/data/branches";
import { inr } from "@/lib/format";
import { Filters } from "@/components/admin/Filters";
import { Card, Empty, PageTitle, SetupRequired, SheetError, Stat } from "@/components/admin/ui";

type SP = Promise<Record<string, string | undefined>>;

function Table({ title, rows }: { title: string; rows: { k: string; count: number; value: number }[] }) {
  return (
    <Card>
      <p className="text-sm font-medium">{title}</p>
      {!rows.length ? (
        <p className="mt-2 text-sm text-muted">No orders in this period.</p>
      ) : (
        <table className="mt-2 w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr><th className="py-1 font-normal">Name</th><th className="py-1 text-right font-normal">Orders</th><th className="py-1 text-right font-normal">Order value</th></tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((r) => (
              <tr key={r.k} className="border-t border-white/5">
                <td className="py-1.5">{r.k}</td>
                <td className="py-1.5 text-right">{r.count}</td>
                <td className="py-1.5 text-right">{inr(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function group<T>(xs: T[], key: (x: T) => string, val: (x: T) => number) {
  const m = new Map<string, { k: string; count: number; value: number }>();
  for (const x of xs) {
    const k = key(x);
    const r = m.get(k) || { k, count: 0, value: 0 };
    r.count += 1;
    r.value += val(x);
    m.set(k, r);
  }
  return [...m.values()].sort((a, b) => b.value - a.value);
}

export default async function Dashboard({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const session = await getStaffSession();
  const isOwner = session?.role === "owner";
  const store = await loadStoreForPage();

  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Dashboard" />
        <SetupRequired />
      </>
    );

  const { o, e, f } = await scopedLists(session!);
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  const inRange = (iso: string) => {
    if (!sp.from && !sp.to) return true;
    const t = Date.parse(iso);
    if (isNaN(t)) return false;
    if (sp.from && t < Date.parse(`${sp.from}T00:00:00+05:30`)) return false;
    if (sp.to && t > Date.parse(`${sp.to}T23:59:59.999+05:30`)) return false;
    return true;
  };

  const orders = o.ok ? filterOrders(o.orders, sp) : [];
  const live = orders.filter((x) => x.status !== "Cancelled");
  // Handed over to the customer: delivered or collected.
  const delivered = orders.filter((x) => x.status === "Delivered" || x.status === "Collected");
  const collected = live.filter((x) => COLLECTED_PAYMENT.includes(x.paymentStatus));
  const awaiting = (o.ok ? filterOrders(o.orders, { branch: sp.branch }) : []).filter((x) => PENDING_STATUSES.includes(x.status));
  const needsBranch = (o.ok ? o.orders : []).filter((x) => !x.branchId && x.status !== "Cancelled" && x.status !== "Delivered");
  const enquiries = e.ok ? e.items.filter((x) => inRange(x.createdAt)) : [];
  const newEnq = (e.ok ? e.items : []).filter((x) => x.stage === "New");
  const fu = f.ok ? f.items : [];
  const now = new Date();
  const dueToday = fu.filter((x) => followUpBucket(x, now) === "today");
  const overdue = fu.filter((x) => followUpBucket(x, now) === "overdue");
  const mine = (xs: typeof fu) => xs.filter((x) => x.assignedTo === session?.uid).length;
  const branchName = (id: string, fallback: string) => store.branches.find((b) => b.id === id)?.name || fallback || "To confirm";
  const incomplete = store.branches.filter((b) => b.active && branchIssues(b).length);

  return (
    <>
      <PageTitle title="Dashboard" sub={`Real records from the Google Sheet. Times in Asia/Kolkata.`}>
        {isOwner && (
          <div className="flex flex-wrap gap-2 text-sm">
            <a className="btn-outline min-h-[40px] px-4" href={`/api/admin/export?type=orders${qs ? "&" + qs : ""}`}>Orders CSV</a>
            <a className="btn-outline min-h-[40px] px-4" href="/api/admin/export?type=enquiries">Enquiries CSV</a>
            <a className="btn-outline min-h-[40px] px-4" href="/api/admin/export?type=customers">Customers CSV</a>
          </div>
        )}
      </PageTitle>
      <Suspense>
        <Filters branches={isOwner ? store.branches : store.branches.filter((b) => b.id === session?.branchId)} />
      </Suspense>

      {(!o.ok || !e.ok || !f.ok) && <SheetError error={[!o.ok && o.error, !e.ok && e.error, !f.ok && f.error].filter(Boolean).join(" · ")} />}

      <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Link href="/admin/enquiries?stage=New"><Stat label="New enquiries" value={String(newEnq.length)} hint={`${enquiries.length} received in period`} /></Link>
        <Link href="/admin/orders"><Stat label="Orders awaiting action" value={String(awaiting.length)} hint="New · Accepted · Packed · Dispatched" /></Link>
        <Stat label="Delivered / collected value" value={inr(delivered.reduce((a, x) => a + x.total, 0))} hint={`${delivered.length} handed over in period`} />
        <Link href="/admin/follow-ups"><Stat label="Follow-ups due today" value={String(dueToday.length)} hint={`${overdue.length} overdue · ${mine(dueToday) + mine(overdue)} assigned to you`} /></Link>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Order value (all live orders)" value={inr(live.reduce((a, x) => a + x.total, 0))} hint={`${live.length} orders, excl. cancelled`} />
        <Stat label="Collected revenue" value={inr(collected.reduce((a, x) => a + x.total, 0))} hint="Verified online payments + marked Collected" />
        <Link href="/admin/orders?branch=_unassigned"><Stat label="Need branch confirmation" value={String(needsBranch.length)} hint="Open orders with no serving branch" /></Link>
        <Stat
          label="All orders (all time)"
          value={String(o.ok ? o.orders.length : 0)}
          hint={`${orders.length} in this period · ${orders.length - live.length} cancelled`}
        />
      </div>
      <p className="mt-2 text-xs text-muted">
        Order value is what customers were charged at checkout. Collected revenue counts only verified online payments and orders a
        staff member marked &ldquo;Collected&rdquo;. Delivered does not mean paid.
      </p>

      {o.ok && !o.orders.length && e.ok && !e.items.length ? (
        <div className="mt-6">
          <Empty title="No orders or enquiries yet">
            Website orders and sign-ups appear here automatically. Add Instagram, WhatsApp and walk-in enquiries from the Enquiries tab.
          </Empty>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <Table title="Orders by branch (excl. cancelled)" rows={group(live, (x) => branchName(x.branchId, x.branch), (x) => x.total)} />
          <Table title="Orders by source (excl. cancelled)" rows={group(live, (x) => x.source || "direct", (x) => x.total)} />
          <Table title="Delivery vs pickup (excl. cancelled)" rows={group(live, (x) => (x.fulfilment === "pickup" ? "Pickup" : "Delivery"), (x) => x.total)} />
          <Table title="Orders by campaign (latest touch)" rows={group(live, (x) => { try { const t = JSON.parse(x.latestUtm || "{}"); return t.utm_campaign || t.utm_source || "none"; } catch { return "none"; } }, (x) => x.total)} />
        </div>
      )}

      {isOwner && incomplete.length > 0 && (
        <Card className="mt-6 border-gold/40">
          <p className="text-sm font-medium">Store locations incomplete</p>
          <p className="mt-1 text-sm text-cream/75">
            {incomplete.map((b) => b.name).join(", ")}: missing verified pins, so &ldquo;Use my location&rdquo; cannot choose a nearest store.
            Pincodes without a coverage entry ask customers to contact you. <Link href="/admin/branches" className="text-gold underline">Fix in Branches</Link>
          </p>
        </Card>
      )}
    </>
  );
}
