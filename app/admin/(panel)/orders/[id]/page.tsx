import Link from "next/link";
import { scopedLists, assignableFor } from "@/lib/scope-data";
import { getStaffSession as _gss } from "@/lib/admin-guard";

import { notFound } from "next/navigation";
import { fetchOrders } from "@/lib/admin-data";
import { callSheet, sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { eligibleBranches, zoneForPincode } from "@/lib/delivery";
import { OrderEditor } from "@/components/admin/OrderEditor";
import { PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  if (!sheetConfig().configured) return <SetupRequired />;
  const session = (await _gss())!;
  const [store, r, audit] = await Promise.all([
    loadStoreForPage(),
    scopedLists(session).then((x) => x.o),
    callSheet<{ audit: Record<string, string>[] }>("listAudit", { entity: "order", entityId: id }),
  ]);
  if (!r.ok) return <SheetError error={r.error} />;
  const order = r.orders.find((o) => o.orderId === id);
  if (!order) notFound();
  const zone = zoneForPincode(order.pincode, store.settings, store.coverage, store.branches);
  // Only the owner can move an order to another branch.
  const options = session.role === "owner" ? eligibleBranches(store.branches, zone).map((b) => ({ id: b.id, name: b.name })) : [];
  return (
    <>
      <Link href="/admin/orders" className="text-sm text-muted hover:text-cream">← All orders</Link>
      <PageTitle title={order.orderId} sub={`${zone ? `${zone} zone` : "Pincode outside delivery zones"} · pincode ${order.pincode}`} />
      <OrderEditor initial={order} branchOptions={options} audit={audit.ok ? audit.audit : []} auditError={audit.ok ? "" : audit.error} />
    </>
  );
}
