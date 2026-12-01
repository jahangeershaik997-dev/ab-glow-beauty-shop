import Link from "next/link";
import { scopedLists, assignableFor } from "@/lib/scope-data";
import { getStaffSession as _gss } from "@/lib/admin-guard";

import { fetchCustomers, fetchEnquiries, fetchFollowUps, followUpBucket } from "@/lib/crm";
import { getStaffSession } from "@/lib/admin-guard";
import { sheetConfig } from "@/lib/sheet";
import { assignableStaff } from "@/lib/staff";
import { FollowUpItem, type FU } from "@/components/admin/crm/FollowUps";
import { Empty, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

export default async function FollowUpsPage({ searchParams }: { searchParams: Promise<{ who?: string; show?: string }> }) {
  const sp = await searchParams;
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Follow-ups" />
        <SetupRequired />
      </>
    );
  const session = (await _gss())!;
  const [{ f, c, e }, staff] = await Promise.all([scopedLists(session), assignableFor(session)]);
  if (!f.ok) return <SheetError error={f.error} />;
  const cust = new Map((c.ok ? c.items : []).map((x) => [x.phone, x]));
  const enq = new Map((e.ok ? e.items : []).map((x) => [x.id, x]));
  const now = new Date();
  const mineOnly = sp.who !== "all";
  const items: FU[] = f.items
    .filter((x) => !mineOnly || x.assignedTo === session?.uid)
    .map((x) => {
      const cu = x.customerPhone ? cust.get(x.customerPhone) : undefined;
      const en = x.enquiryId ? enq.get(x.enquiryId) : undefined;
      const phone = cu?.phone || en?.phone || "";
      return {
        ...x,
        bucket: followUpBucket(x, now),
        phone,
        who: cu?.name || en?.name || (phone ? `+91 ${phone}` : x.enquiryId || ""),
        marketingConsent: cu?.marketingConsent || en?.marketingConsent || "No",
      };
    })
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const by = (b: FU["bucket"]) => items.filter((x) => x.bucket === b);
  const section = (title: string, list: FU[], empty: string) => (
    <section className="mt-6">
      <h2 className="mb-2 font-serif text-2xl">{title} <span className="text-base text-muted">({list.length})</span></h2>
      {list.length ? <div className="space-y-2">{list.map((x) => <FollowUpItem key={x.id} f={x} staff={staff} />)}</div> : <p className="text-sm text-muted">{empty}</p>}
    </section>
  );
  const done = by("closed").sort((a, b) => b.dueAt.localeCompare(a.dueAt)).slice(0, 20);
  return (
    <>
      <PageTitle title="Follow-ups" sub="Reminders in India time (Asia/Kolkata). Nothing is sent automatically; WhatsApp opens a message for you to review and send." />
      <div className="flex gap-2">
        <Link href="/admin/follow-ups" className={`rounded-full px-3 py-1.5 text-sm ${mineOnly ? "bg-gold text-deep" : "border border-line/15"}`}>Mine</Link>
        <Link href="/admin/follow-ups?who=all" className={`rounded-full px-3 py-1.5 text-sm ${!mineOnly ? "bg-gold text-deep" : "border border-line/15"}`}>Everyone</Link>
      </div>
      {!f.items.length ? (
        <div className="mt-6">
          <Empty title="No follow-ups yet">Add them from a customer or enquiry page.</Empty>
        </div>
      ) : (
        <>
          {section("Overdue", by("overdue"), "Nothing overdue.")}
          {section("Today", by("today"), "Nothing else due today.")}
          {section("Upcoming", by("upcoming"), "Nothing scheduled.")}
          {sp.show === "done" ? section("Recently closed", done, "None.") : (
            <p className="mt-6 text-sm"><Link className="text-gold underline" href={`/admin/follow-ups?${mineOnly ? "" : "who=all&"}show=done`}>Show recently closed</Link></p>
          )}
        </>
      )}
    </>
  );
}
