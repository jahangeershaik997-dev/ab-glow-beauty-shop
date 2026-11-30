import Link from "next/link";
import { scopedLists, assignableFor } from "@/lib/scope-data";
import { getStaffSession as _gss } from "@/lib/admin-guard";

import { notFound } from "next/navigation";
import { fetchCustomers, fetchEnquiries, fetchFollowUps, followUpBucket, normalizeIndianPhone } from "@/lib/crm";
import { fetchOrders } from "@/lib/admin-data";
import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { assignableStaff } from "@/lib/staff";
import { inr } from "@/lib/format";
import { CustomerEditor } from "@/components/admin/crm/CustomerEditor";
import { FollowUpItem, NewFollowUp } from "@/components/admin/crm/FollowUps";
import { Badge, Card, PageTitle, SetupRequired, SheetError, statusTone } from "@/components/admin/ui";

export default async function CustomerPage({ params }: { params: Promise<{ phone: string }> }) {
  if (!sheetConfig().configured) return <SetupRequired />;
  const phone = normalizeIndianPhone(decodeURIComponent((await params).phone));
  if (!phone) notFound();
  const session = (await _gss())!;
  const [{ c, o, f, e }, store, staff] = await Promise.all([scopedLists(session), loadStoreForPage(), assignableFor(session)]);
  if (!c.ok) return <SheetError error={c.error} />;
  const cust = c.items.find((x) => x.phone === phone);
  if (!cust) notFound();
  const orders = o.ok ? o.orders.filter((x) => x.phone === phone) : [];
  const fus = (f.ok ? f.items : [])
    .filter((x) => x.customerPhone === phone)
    .map((x) => ({ ...x, bucket: followUpBucket(x), phone, who: cust.name, marketingConsent: cust.marketingConsent }))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const enqs = (e.ok ? e.items : []).filter((x) => x.customerPhone === phone || x.phone === phone);
  return (
    <>
      <Link href="/admin/customers" className="text-sm text-muted hover:text-cream">← Customers</Link>
      <PageTitle title={cust.name || `+91 ${phone}`} sub={`+91 ${phone} · ${cust.source || "—"}`} />
      <div className="grid gap-4 md:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <CustomerEditor customer={cust} branches={store.branches.filter((b) => b.active).map((b) => ({ id: b.id, name: b.name }))} />
          <Card>
            <p className="text-sm font-medium">Orders ({orders.length})</p>
            {!o.ok && <p className="mt-2 text-sm text-red-300">Could not load orders: {o.error}</p>}
            {o.ok && !orders.length && <p className="mt-2 text-sm text-muted">No orders yet.</p>}
            <div className="mt-2 space-y-2">
              {orders.map((x) => (
                <Link key={x.orderId} href={`/admin/orders/${encodeURIComponent(x.orderId)}`} className="block rounded-lg border border-white/10 p-3 text-sm hover:border-gold/40">
                  <div className="flex justify-between gap-2"><span className="font-mono text-gold">{x.orderId}</span><Badge tone={statusTone(x.status)}>{x.status}</Badge></div>
                  <div className="mt-1 flex justify-between text-cream/80"><span>{x.items}</span><span className="tabular-nums">{inr(x.total)}</span></div>
                </Link>
              ))}
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card>
            <p className="mb-3 text-sm font-medium">Follow-ups</p>
            <NewFollowUp staff={staff} customerPhone={phone} />
            <div className="mt-3 space-y-2">
              {fus.map((x) => <FollowUpItem key={x.id} f={x} staff={staff} showLink={false} />)}
              {!fus.length && <p className="text-sm text-muted">None yet.</p>}
            </div>
          </Card>
          {enqs.length > 0 && (
            <Card>
              <p className="text-sm font-medium">Enquiries</p>
              <ul className="mt-2 space-y-1 text-sm">
                {enqs.map((x) => (
                  <li key={x.id}><Link className="text-gold underline" href={`/admin/enquiries/${x.id}`}>{x.source} · {x.stage}</Link> <span className="text-muted">{x.message.slice(0, 60)}</span></li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
