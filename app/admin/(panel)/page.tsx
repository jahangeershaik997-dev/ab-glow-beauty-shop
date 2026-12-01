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
import { reorderList } from "@/lib/reorders";
import { Filters } from "@/components/admin/Filters";
import { Badge, Card, Empty, PageTitle, SetupRequired, SheetError, statusTone } from "@/components/admin/ui";

type SP = Promise<Record<string, string | undefined>>;

function BarList({ title, rows }: { title: string; rows: { k: string; count: number; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Card>
      <p className="text-sm font-semibold text-cream">{title}</p>
      {!rows.length ? (
        <p className="mt-2 text-sm text-muted">No orders in this period.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.slice(0, 6).map((r) => (
            <li key={r.k}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate text-cream/85">{r.k}</span>
                <span className="shrink-0 tabular-nums text-cream">{inr(r.value)} <span className="text-xs text-muted">· {r.count}</span></span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-line/10">
                <div className="h-full rounded-full bg-gradient-to-r from-royal to-gold" style={{ width: `${Math.max(4, (r.value / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Kpi({ href, icon, label, value, hint, tone = "royal" }: { href?: string; icon: string; label: string; value: string; hint?: string; tone?: "royal" | "gold" | "green" | "red" }) {
  const t = { royal: "bg-royal/10 text-royal", gold: "bg-gold/15 text-gold", green: "bg-emerald-500/10 text-emerald-700", red: "bg-red-500/10 text-red-700" }[tone];
  const inner = (
    <div className="h-full rounded-2xl border border-line/10 bg-ink2 p-3.5 shadow-sm transition active:scale-[0.98] md:hover:shadow-md">
      <div className="flex items-center gap-2">
        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-sm ${t}`} aria-hidden>{icon}</span>
        <p className="truncate text-xs font-medium text-cream/80">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-cream">{value}</p>
      {hint && <p className="mt-0.5 truncate text-[11px] text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} className="block h-full">{inner}</Link> : inner;
}

function Row({ href, label, count, tone }: { href: string; label: string; count: number; tone: string }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-3 px-4 py-3.5 active:bg-line/5">
      <span className="text-sm text-cream">{label}</span>
      <span className="flex items-center gap-2">
        <span className={`min-w-7 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums ${count ? tone : "bg-line/5 text-muted"}`}>{count}</span>
        <span className="text-muted" aria-hidden>›</span>
      </span>
    </Link>
  );
}

const IST = 330 * 60000;
const istDay = (t: number) => new Date(t + IST).toISOString().slice(0, 10);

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

  const { o, c, e, f } = await scopedLists(session!);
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

  const hour = Number(new Date(Date.now() + IST).toISOString().slice(11, 13));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = istDay(Date.now());
  const branchQ = sp.branch ? `&branch=${encodeURIComponent(sp.branch)}` : "";
  const periods = [
    { k: "today", label: "Today", from: today, to: today },
    { k: "7", label: "7 days", from: istDay(Date.now() - 6 * 86400000), to: today },
    { k: "30", label: "30 days", from: istDay(Date.now() - 29 * 86400000), to: today },
    { k: "all", label: "All time", from: "", to: "" },
  ];
  const activePeriod = periods.find((p) => (p.from || "") === (sp.from || "") && (p.to || "") === (sp.to || ""))?.k;
  const orderValue = live.reduce((a, x) => a + x.total, 0);
  const collectedValue = collected.reduce((a, x) => a + x.total, 0);
  // Daily summary (all orders in scope, independent of the period filter).
  const allLive = (o.ok ? o.orders : []).filter((x) => x.status !== "Cancelled");
  const yesterday = istDay(Date.now() - 86400000);
  const day = (d: string) => allLive.filter((x) => x.createdAt && istDay(Date.parse(x.createdAt)) === d);
  const yOrders = day(yesterday);
  const tOrders = day(today);
  const openNow = allLive.filter((x) => PENDING_STATUSES.includes(x.status)).length;
  const reorderDue = o.ok && c.ok ? reorderList(o.orders, c.items).filter((r) => !r.lapsed).length : 0;
  const recent = [...live].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")).slice(0, 5);
  const when = (iso: string) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

  return (
    <>
      {/* Greeting + period */}
      <section className="band -mx-4 -mt-6 px-4 pb-6 pt-5 md:mx-0 md:mt-0 md:rounded-3xl md:px-6">
        <p className="text-xs text-cream/70">{new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="mt-1 font-serif text-3xl text-cream">{greet}, {session?.name?.split(" ")[0] || "there"}</h1>
        <p className="mt-1 text-sm text-cream/75">Here&apos;s your business at a glance.</p>
        <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
          {periods.map((p) => (
            <Link
              key={p.k}
              href={`/admin?from=${p.from}&to=${p.to}${branchQ}`}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${activePeriod === p.k ? "bg-gold text-deep" : "bg-line/10 text-cream"}`}
            >
              {p.label}
            </Link>
          ))}
        </div>
      </section>

      <details className="mt-3 rounded-2xl border border-line/10 bg-ink2 [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm text-cream">
          <span>Custom dates &amp; branch filter</span><span className="text-muted">▾</span>
        </summary>
        <div className="px-4 pb-4">
          <Suspense>
            <Filters branches={isOwner ? store.branches : store.branches.filter((b) => b.id === session?.branchId)} />
          </Suspense>
        </div>
      </details>

      {(!o.ok || !e.ok || !f.ok) && <div className="mt-3"><SheetError error={[!o.ok && o.error, !e.ok && e.error, !f.ok && f.error].filter(Boolean).join(" · ")} /></div>}

      {/* Daily summary */}
      <div className="mt-4 grid grid-cols-3 divide-x divide-line/10 overflow-hidden rounded-2xl border border-line/10 bg-ink2 text-center">
        <div className="p-3">
          <p className="text-[11px] uppercase tracking-wider text-muted">Yesterday</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-cream">{yOrders.length} <span className="text-xs font-normal text-muted">orders</span></p>
          <p className="text-xs tabular-nums text-cream/80">{inr(yOrders.reduce((a, x) => a + x.total, 0))}</p>
        </div>
        <div className="p-3">
          <p className="text-[11px] uppercase tracking-wider text-muted">Today</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-cream">{tOrders.length} <span className="text-xs font-normal text-muted">orders</span></p>
          <p className="text-xs tabular-nums text-cream/80">{inr(tOrders.reduce((a, x) => a + x.total, 0))}</p>
        </div>
        <Link href="/admin/orders" className="p-3">
          <p className="text-[11px] uppercase tracking-wider text-muted">Open now</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-cream">{openNow}</p>
          <p className="text-xs text-cream/80">to deliver</p>
        </Link>
      </div>

      {/* KPIs */}
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi href="/admin/orders" icon="▣" label="Orders" value={String(live.length)} hint={`${orders.length - live.length} cancelled in period`} />
        <Kpi icon="₹" tone="gold" label="Order value" value={inr(orderValue)} hint="Charged at checkout" />
        <Kpi icon="✓" tone="green" label="Delivered / collected" value={String(delivered.length)} hint={inr(delivered.reduce((a, x) => a + x.total, 0))} />
        <Kpi href="/admin/enquiries" icon="✉" label="Enquiries" value={String(enquiries.length)} hint={`${newEnq.length} new, not yet handled`} />
      </div>

      {/* Revenue */}
      <Card className="mt-3">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-semibold text-cream">Money collected</p>
          <p className="text-xs text-muted">of {inr(orderValue)} order value</p>
        </div>
        <p className="mt-1 text-3xl font-semibold tabular-nums text-cream">{inr(collectedValue)}</p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line/10">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400" style={{ width: `${orderValue ? Math.min(100, (collectedValue / orderValue) * 100) : 0}%` }} />
        </div>
        <p className="mt-2 text-[11px] text-muted">Only verified online payments and orders marked &ldquo;Collected&rdquo;. Delivered does not mean paid.</p>
      </Card>

      {/* Needs attention */}
      <h2 className="mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Needs your attention</h2>
      <div className="divide-y divide-line/10 overflow-hidden rounded-2xl border border-line/10 bg-ink2">
        <Row href="/admin/orders" label="Orders awaiting action" count={awaiting.length} tone="bg-gold/20 text-deep" />
        <Row href="/admin/enquiries?stage=New" label="New enquiries" count={newEnq.length} tone="bg-royal/10 text-royal" />
        <Row href="/admin/follow-ups" label={`Follow-ups due today${mine(dueToday) ? ` (${mine(dueToday)} yours)` : ""}`} count={dueToday.length} tone="bg-royal/10 text-royal" />
        <Row href="/admin/follow-ups" label="Overdue follow-ups" count={overdue.length} tone="bg-red-500/10 text-red-700" />
        <Row href="/admin/reorders" label="Customers due to reorder" count={reorderDue} tone="bg-emerald-500/10 text-emerald-700" />
        {isOwner && <Row href="/admin/orders?branch=_unassigned" label="Orders needing a branch" count={needsBranch.length} tone="bg-red-500/10 text-red-700" />}
      </div>

      {/* Recent orders */}
      <div className="mb-2 mt-6 flex items-baseline justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Recent orders</h2>
        <Link href="/admin/orders" className="text-sm text-royal">See all</Link>
      </div>
      {o.ok && !o.orders.length && e.ok && !e.items.length ? (
        <Empty title="No orders or enquiries yet">
          Website orders and sign-ups appear here automatically. Add Instagram, WhatsApp and walk-in enquiries from the Enquiries tab.
        </Empty>
      ) : !recent.length ? (
        <Card><p className="text-sm text-muted">No orders in this period.</p></Card>
      ) : (
        <ul className="divide-y divide-line/10 overflow-hidden rounded-2xl border border-line/10 bg-ink2">
          {recent.map((x) => (
            <li key={x.orderId}>
              <Link href={`/admin/orders/${encodeURIComponent(x.orderId)}`} className="flex items-center gap-3 px-4 py-3 active:bg-line/5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-royal/10 text-sm font-semibold text-royal">{(x.customer || "?").slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-cream">{x.customer || "Customer"}</span>
                  <span className="block truncate text-xs text-muted">{x.orderId} · {when(x.createdAt)}</span>
                </span>
                <span className="text-right">
                  <span className="block text-sm font-semibold tabular-nums text-cream">{inr(x.total)}</span>
                  <Badge tone={statusTone(x.status)}>{x.status}</Badge>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* Breakdowns */}
      {live.length > 0 && (
        <>
          <h2 className="mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Insights</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <BarList title="By branch" rows={group(live, (x) => branchName(x.branchId, x.branch), (x) => x.total)} />
            <BarList title="By source" rows={group(live, (x) => x.source || "direct", (x) => x.total)} />
            <BarList title="Delivery vs pickup" rows={group(live, (x) => (x.fulfilment === "pickup" ? "Pickup" : "Delivery"), (x) => x.total)} />
            <BarList title="By campaign" rows={group(live, (x) => { try { const t = JSON.parse(x.latestUtm || "{}"); return t.utm_campaign || t.utm_source || "none"; } catch { return "none"; } }, (x) => x.total)} />
          </div>
        </>
      )}

      {isOwner && (
        <>
          <h2 className="mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Reports</h2>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <a className="rounded-2xl border border-line/10 bg-ink2 p-3 text-cream" href={`/api/admin/export?type=orders${qs ? "&" + qs : ""}`}><span className="block text-lg text-gold">⤓</span>Orders CSV</a>
            <a className="rounded-2xl border border-line/10 bg-ink2 p-3 text-cream" href="/api/admin/export?type=enquiries"><span className="block text-lg text-gold">⤓</span>Enquiries CSV</a>
            <a className="rounded-2xl border border-line/10 bg-ink2 p-3 text-cream" href="/api/admin/export?type=customers"><span className="block text-lg text-gold">⤓</span>Customers CSV</a>
          </div>
          <p className="mt-2 px-1 text-[11px] text-muted">All orders ever: {o.ok ? o.orders.length : 0}. Times in India (IST).</p>
        </>
      )}

      {isOwner && incomplete.length > 0 && (
        <Card className="mt-4 border-gold/40">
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
