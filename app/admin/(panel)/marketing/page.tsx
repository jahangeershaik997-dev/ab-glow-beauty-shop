import Link from "next/link";
import { getStaffSession } from "@/lib/admin-guard";
import { fetchLeads, fetchOrders, DONE_STATUSES, COLLECTED_PAYMENT } from "@/lib/admin-data";
import { getGa4Report } from "@/lib/ga4";
import { Card, NoAccess, PageTitle, Stat } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const IST = 330 * 60000;
const istDate = (t: number) => new Date(t + IST).toISOString().slice(0, 10);

/** Resolve the filter to IST calendar dates (inclusive). */
function range(sp: Record<string, string | undefined>) {
  const today = istDate(Date.now());
  const r = sp.range || "7";
  if (r === "custom" && /^\d{4}-\d{2}-\d{2}$/.test(sp.from || "") && /^\d{4}-\d{2}-\d{2}$/.test(sp.to || "") && sp.from! <= sp.to!)
    return { key: r, start: sp.from!, end: sp.to! > today ? today : sp.to! };
  const days = r === "today" ? 1 : r === "30" ? 30 : 7;
  return { key: r === "today" || r === "30" ? r : "7", start: istDate(Date.now() - (days - 1) * 86400000), end: today };
}
const inRange = (iso: string, start: string, end: string) => {
  if (!iso) return false;
  const d = istDate(Date.parse(iso));
  return d >= start && d <= end;
};
const isQr = (...v: string[]) => v.some((x) => /villa_banner/i.test(x || ""));
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function List({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <Card>
      <h3 className="mb-2 text-sm font-semibold text-cream">{title}</h3>
      {rows.length ? (
        <ul className="space-y-1 text-sm">
          {rows.map(([k, v]) => (
            <li key={k} className="flex justify-between gap-3"><span className="truncate text-cream/80">{k}</span><span className="text-gold">{v}</span></li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">No data for this period.</p>}
    </Card>
  );
}

export default async function MarketingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if ((await getStaffSession())?.role !== "owner") return <NoAccess />;
  const sp = await searchParams;
  const { key, start, end } = range(sp);
  const [ga, o, l] = await Promise.all([getGa4Report(start, end), fetchOrders(), fetchLeads()]);
  const orders = o.ok ? o.orders.filter((x) => inRange(x.createdAt, start, end) && x.status !== "Cancelled") : [];
  const leads = l.ok ? l.leads.filter((x) => inRange(x.createdAt, start, end)) : [];
  const handed = orders.filter((x) => DONE_STATUSES.includes(x.status));
  const paid = orders.filter((x) => COLLECTED_PAYMENT.includes(x.paymentStatus));
  const qrOrders = orders.filter((x) => isQr(x.source, x.latestUtm));
  const qrLeads = leads.filter((x) => isQr(x.source, x.page));
  const tab = (k: string, label: string) => (
    <Link href={`/admin/marketing?range=${k}`} className={`rounded-full border px-3 py-1 text-sm ${key === k ? "border-gold text-gold" : "border-white/15 text-cream/80"}`}>{label}</Link>
  );
  return (
    <>
      <PageTitle title="Marketing" sub={`Dates in India time (IST): ${start} to ${end}. Website visits come from Google Analytics; orders and enquiries come from the CRM. The two are never mixed.`} />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        {tab("today", "Today")}{tab("7", "7 days")}{tab("30", "30 days")}
        <form className="flex flex-wrap items-end gap-2 text-sm" action="/admin/marketing">
          <input type="hidden" name="range" value="custom" />
          <input type="date" name="from" defaultValue={key === "custom" ? start : ""} className="rounded border border-white/15 bg-ink2 px-2 py-1 text-cream" aria-label="From" />
          <input type="date" name="to" defaultValue={key === "custom" ? end : ""} className="rounded border border-white/15 bg-ink2 px-2 py-1 text-cream" aria-label="To" />
          <button className="btn-gold-sm">Apply</button>
        </form>
      </div>

      <h2 className="mb-2 mt-6 font-serif text-xl text-cream">Website visitors (Google Analytics)</h2>
      {!ga.ok ? (
        <Card>
          <p className="font-semibold text-gold">{ga.error === "Analytics setup pending" ? "Analytics setup pending" : "Google Analytics could not be loaded"}</p>
          {ga.setup ? (
            <div className="mt-2 space-y-1 text-sm text-cream/80">
              <p>Missing server settings: {ga.setup.join(", ")}. Visitor numbers are not estimated from orders.</p>
              <p>Steps (free): create a Google Cloud service account, enable the &ldquo;Google Analytics Data API&rdquo;, add the service account email as a Viewer in GA4 (Admin → Property access management), then add GA4_PROPERTY_ID, GA4_CLIENT_EMAIL and GA4_PRIVATE_KEY in Vercel → Settings → Environment Variables. See docs/analytics.md.</p>
              <p><a className="underline" href="https://analytics.google.com/" target="_blank" rel="noreferrer">Open Google Analytics</a></p>
            </div>
          ) : <p className="mt-2 text-sm text-cream/80">{ga.error}</p>}
        </Card>
      ) : (
        <>
          <p className="mb-2 text-xs text-muted">Updated {new Date(ga.fetchedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} (refreshes every 15 minutes). Only visitors who accepted analytics are counted; ad blockers and Google&apos;s privacy thresholds hide some visits, so real traffic is higher. Location is approximate (from the network), &ldquo;Unknown&rdquo; when Google can&apos;t tell.</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Stat label="Visitors" value={String(ga.totals.activeUsers)} />
            <Stat label="New visitors" value={String(ga.totals.newUsers)} />
            <Stat label="Returning (approx.)" value={String(Math.max(0, ga.totals.activeUsers - ga.totals.newUsers))} />
            <Stat label="Sessions" value={String(ga.totals.sessions)} />
            <Stat label="Page views" value={String(ga.totals.pageViews)} />
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <List title="Sources" rows={ga.sources.map((x) => [x.name, x.sessions])} />
            <List title="Campaigns" rows={ga.campaigns.map((x) => [`${x.campaign} · ${x.source} · ${x.content}`, x.sessions])} />
            <List title="Devices" rows={ga.devices.map((x) => [x.name, x.users])} />
            <List title="Cities (approx.)" rows={ga.cities.map((x) => [x.name, x.users])} />
            <List title="Regions" rows={ga.regions.map((x) => [x.name, x.users])} />
            <List title="Countries" rows={ga.countries.map((x) => [x.name, x.users])} />
            <List title="Top pages" rows={ga.pages.map((x) => [x.path, x.views])} />
            <List title="Top products viewed" rows={ga.products.map((x) => [x.name, x.views])} />
            <List title="Funnel (events)" rows={["view_item", "add_to_cart", "begin_checkout", "order_placed", "purchase", "whatsapp_click", "generate_lead", "select_pickup"].map((e) => [e, ga.events[e] || 0])} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="QR-attributed visits" value={String(ga.qr.sessions)} hint="Sessions from the villa banner QR" />
            <Stat label="QR WhatsApp clicks" value={String(ga.qr.whatsappClicks)} />
          </div>
        </>
      )}

      <h2 className="mb-2 mt-8 font-serif text-xl text-cream">Actual results (CRM)</h2>
      {!o.ok || !l.ok ? <Card><p className="text-sm text-cream/80">CRM data unavailable: {(!o.ok && o.error) || (!l.ok && l.error)}</p></Card> : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Enquiries saved" value={String(leads.length)} />
          <Stat label="Pickup enquiries" value={String(leads.filter((x) => /pickup/i.test(x.source)).length)} />
          <Stat label="Orders saved" value={String(orders.length)} hint="Excludes cancelled" />
          <Stat label="Delivered / collected" value={String(handed.length)} />
          <Stat label="Money collected" value={inr(paid.reduce((s, x) => s + x.total, 0))} hint="Only orders marked paid" />
          <Stat label="QR enquiries" value={String(qrLeads.length)} />
          <Stat label="QR orders saved" value={String(qrOrders.length)} />
          <Stat label="QR delivered / collected" value={String(qrOrders.filter((x) => DONE_STATUSES.includes(x.status)).length)} />
        </div>
      )}
    </>
  );
}
