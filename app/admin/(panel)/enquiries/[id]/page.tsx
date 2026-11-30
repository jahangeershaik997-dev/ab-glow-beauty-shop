import Link from "next/link";
import { scopedLists, assignableFor } from "@/lib/scope-data";
import { getStaffSession as _gss } from "@/lib/admin-guard";

import { notFound } from "next/navigation";
import { fetchCustomers, fetchEnquiries, fetchFollowUps, followUpBucket } from "@/lib/crm";
import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { assignableStaff } from "@/lib/staff";
import { EnquiryEditor } from "@/components/admin/crm/EnquiryEditor";
import { FollowUpItem, NewFollowUp } from "@/components/admin/crm/FollowUps";
import { Card, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  if (!sheetConfig().configured) return <SetupRequired />;
  const id = decodeURIComponent((await params).id);
  const session = (await _gss())!;
  const [{ e, f, c }, staff] = await Promise.all([scopedLists(session), assignableFor(session)]);
  if (!e.ok) return <SheetError error={e.error} />;
  const enq = e.items.find((x) => x.id === id);
  if (!enq) notFound();
  const existing = c.ok && enq.phone ? c.items.find((x) => x.phone === enq.phone) : undefined;
  const fus = (f.ok ? f.items : [])
    .filter((x) => x.enquiryId === id)
    .map((x) => ({ ...x, bucket: followUpBucket(x), phone: enq.phone, who: enq.name || enq.phone, marketingConsent: enq.marketingConsent }))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return (
    <>
      <Link href="/admin/enquiries" className="text-sm text-muted hover:text-cream">← Enquiries</Link>
      <PageTitle title={enq.name || (enq.phone ? `+91 ${enq.phone}` : "Enquiry")} sub={`${enq.source} · ${enq.id}`} />
      <div className="grid gap-4 md:grid-cols-[1fr_360px]">
        <EnquiryEditor isOwner={session.role === "owner"} branches={(await loadStoreForPage()).branches.filter((b) => b.active).map((b) => ({ id: b.id, name: b.name }))} enquiry={enq} staff={staff} existingCustomer={existing ? { phone: existing.phone, name: existing.name } : null} />
        <Card>
          <p className="mb-3 text-sm font-medium">Follow-ups</p>
          <NewFollowUp staff={staff} enquiryId={id} customerPhone={enq.customerPhone} />
          <div className="mt-3 space-y-2">
            {fus.map((x) => <FollowUpItem key={x.id} f={x} staff={staff} showLink={false} />)}
            {!fus.length && <p className="text-sm text-muted">None yet.</p>}
          </div>
        </Card>
      </div>
    </>
  );
}
