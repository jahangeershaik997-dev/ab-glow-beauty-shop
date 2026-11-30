import { requireStaff, noStore } from "@/lib/admin-guard";
import { jsonNoStore, storageMissing } from "@/lib/admin-api";
import { fetchOrders, filterOrders, toCsv } from "@/lib/admin-data";
import { fetchCustomers, fetchEnquiries, fetchFollowUps } from "@/lib/crm";
import { assignableStaff } from "@/lib/staff";

/**
 * CSV export. Owner only: exports contain customer personal data.
 * Every cell is escaped against spreadsheet formula injection (see toCsv).
 */
export async function GET(req: Request) {
  const g = await requireStaff(req, ["owner"]);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const u = new URL(req.url);
  const type = u.searchParams.get("type") || "orders";
  const f = Object.fromEntries(["from", "to", "branch", "status", "q"].map((k) => [k, u.searchParams.get(k) || undefined]));
  const staff = Object.fromEntries((await assignableStaff()).map((s) => [s.id, s.name]));
  const fail = (e: string) => jsonNoStore({ error: e }, 502);
  let csv = "";

  if (type === "customers") {
    const r = await fetchCustomers();
    if (!r.ok) return fail(r.error);
    csv = toCsv(
      ["Phone", "Name", "Area", "Address", "Pincode", "Preferred branch", "Order-update consent", "Marketing consent", "Consent updated", "Source", "Created"],
      r.items.map((c) => [c.phone, c.name, c.area, c.address, c.pincode, c.preferredBranchId, c.orderUpdatesConsent, c.marketingConsent, c.consentUpdatedAt, c.source, c.createdAt]),
    );
  } else if (type === "enquiries") {
    const r = await fetchEnquiries();
    if (!r.ok) return fail(r.error);
    csv = toCsv(
      ["ID", "Created", "Name", "Phone", "Source", "Stage", "Assigned to", "Next action", "Next action at", "Customer", "Marketing consent", "Message"],
      r.items.map((e) => [e.id, e.createdAt, e.name, e.phone, e.source, e.stage, staff[e.assignedTo] || e.assignedTo, e.nextAction, e.nextActionAt, e.customerPhone, e.marketingConsent, e.message]),
    );
  } else if (type === "followups") {
    const r = await fetchFollowUps();
    if (!r.ok) return fail(r.error);
    csv = toCsv(
      ["ID", "Due (UTC)", "Status", "Assigned to", "Note", "Customer", "Enquiry", "Created by", "Done at"],
      r.items.map((x) => [x.id, x.dueAt, x.status, staff[x.assignedTo] || x.assignedTo, x.note, x.customerPhone, x.enquiryId, x.createdBy, x.doneAt]),
    );
  } else {
    const r = await fetchOrders();
    if (!r.ok) return fail(r.error);
    const orders = filterOrders(r.orders, f);
    csv = toCsv(
      ["Order ID", "Date (UTC)", "Customer", "Phone", "Area", "Address", "Landmark", "Pincode", "Items", "Subtotal", "Delivery fee", "Cold pack", "COD fee", "Discount", "Total", "Payment type", "Payment status", "Fulfilment", "Pickup charge", "Branch / pickup point", "Assignment", "Coupon", "Source (first touch)", "Latest campaign", "Interested area", "Order-update consent", "Status", "My share (30%)", "Owner share (70%)", "Notes"],
      orders.map((o) => [o.orderId, o.createdAt, o.customer, o.phone, o.area, o.address, o.landmark, o.pincode, o.items, o.subtotal, o.deliveryFee, o.coldPackFee, o.codFee, o.discount, o.total, o.paymentType, o.paymentStatus, o.fulfilment, o.pickupFee, o.branch, o.assignmentMethod, o.coupon, o.source, o.latestUtm, o.interestedArea, o.whatsappConsent ? "Yes" : "No", o.status, o.myShare, o.ownerShare, o.notes]),
    );
  }
  const name = `abglow-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(csv, { headers: { ...noStore, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` } });
}
