import Link from "next/link";
import { scopedLists, assignableFor } from "@/lib/scope-data";
import { ENQUIRY_STAGES, fetchEnquiries, normalizeIndianPhone } from "@/lib/crm";
import { getStaffSession } from "@/lib/admin-guard";
import { sheetConfig } from "@/lib/sheet";
import { assignableStaff } from "@/lib/staff";
import { AddEnquiry, ImportLeads } from "@/components/admin/crm/AddEnquiry";
import { Badge, Card, Empty, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

const tone = (s: string) => (s === "New" ? "gold" : s === "Converted" ? "green" : s === "Closed" ? "muted" : "blue");
const fmt = (iso: string) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ stage?: string; q?: string; mine?: string }> }) {
  const sp = await searchParams;
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Enquiries" />
        <SetupRequired />
      </>
    );
  const session = (await getStaffSession())!;
  const [{ e: r }, staff] = await Promise.all([scopedLists(session), assignableFor(session)]);
  const name = (id: string) => staff.find((s) => s.id === id)?.name || (id ? "Former staff" : "Unassigned");
  const q = (sp.q || "").trim().toLowerCase();
  const phone = normalizeIndianPhone(q);
  const list = !r.ok
    ? []
    : r.items
        .filter((x) => !sp.stage || x.stage === sp.stage)
        .filter((x) => !sp.mine || x.assignedTo === session?.uid)
        .filter((x) => !q || x.name.toLowerCase().includes(q) || (phone ? x.phone === phone : q.replace(/\D/g, "").length >= 4 && x.phone.includes(q.replace(/\D/g, ""))))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const counts = Object.fromEntries(ENQUIRY_STAGES.map((s) => [s, r.ok ? r.items.filter((x) => x.stage === s).length : 0]));
  const tab = (label: string, params: Record<string, string>) => {
    const href = "/admin/enquiries" + (Object.keys(params).length ? "?" + new URLSearchParams(params) : "");
    const active = (params.stage || "") === (sp.stage || "") && (params.mine || "") === (sp.mine || "");
    return (
      <Link key={label} href={href} className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${active ? "bg-gold text-ink" : "border border-white/15 text-cream/80"}`}>
        {label}
      </Link>
    );
  };
  return (
    <>
      <PageTitle
        title="Enquiries"
        sub="Website sign-ups arrive automatically. Instagram, WhatsApp, walk-in and phone enquiries are added by staff: chats are not synced automatically."
      />
      <div className="mb-3 flex flex-wrap gap-2">
        <AddEnquiry staff={staff} />
        {session?.role === "owner" && <ImportLeads />}
      </div>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
        {tab("All", {})}
        {tab("Mine", { mine: "1" })}
        {ENQUIRY_STAGES.map((s) => tab(`${s} (${counts[s]})`, { stage: s }))}
      </div>
      <form className="mb-4 flex gap-2" action="/admin/enquiries">
        {sp.stage && <input type="hidden" name="stage" value={sp.stage} />}
        <input name="q" defaultValue={sp.q} placeholder="Search name or phone" className="w-full rounded-lg border border-white/15 bg-ink px-3 py-2.5 text-cream outline-none focus:border-gold" />
        <button className="btn-gold-sm">Search</button>
      </form>
      {!r.ok ? (
        <SheetError error={r.error} />
      ) : !r.items.length ? (
        <Empty title="No enquiries yet">Add one when someone messages on Instagram or WhatsApp, calls, or walks in.</Empty>
      ) : !list.length ? (
        <Empty title="Nothing in this view" />
      ) : (
        <div className="space-y-2">
          {list.map((x) => (
            <Link key={x.id} href={`/admin/enquiries/${x.id}`} className="block">
              <Card className="!p-3 hover:border-gold/40">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate">{x.name || (x.phone ? `+91 ${x.phone}` : "Unnamed")}</p>
                  <Badge tone={tone(x.stage)}>{x.stage}</Badge>
                </div>
                <p className="mt-1 truncate text-sm text-cream/70">{x.message || "—"}</p>
                <p className="mt-1 text-xs text-muted">
                  {x.source}{x.area ? ` · ${x.area}` : ""}{(() => { try { const t = JSON.parse(x.latestUtm || "{}"); return t.utm_campaign ? ` · ${t.utm_campaign}` : ""; } catch { return ""; } })()} · {fmt(x.createdAt)} · {name(x.assignedTo)}
                  {x.nextAction ? ` · Next: ${x.nextAction}${x.nextActionAt ? " (" + fmt(x.nextActionAt) + ")" : ""}` : ""}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
