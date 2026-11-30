import { requireAdmin, noStore } from "@/lib/admin-guard";
import { jsonNoStore, storageMissing } from "@/lib/admin-api";
import { fetchLeads, fetchOrders, filterOrders, toCsv } from "@/lib/admin-data";
import { customersFromOrders } from "@/lib/admin-reports";

export async function GET(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const u = new URL(req.url);
  const type = u.searchParams.get("type") || "orders";
  const f = Object.fromEntries(["from", "to", "branch", "status", "q"].map((k) => [k, u.searchParams.get(k) || undefined]));
  let csv = "";
  if (type === "leads") {
    const r = await fetchLeads();
    if (!r.ok) return jsonNoStore({ error: r.error }, 502);
    csv = toCsv(["Date", "Phone", "WhatsApp consent", "Source", "Page", "Status"], r.leads.map((l) => [l.createdAt, l.phone, l.whatsappConsent ? "Yes" : "No", l.source, l.page, l.status]));
  } else {
    const r = await fetchOrders();
    if (!r.ok) return jsonNoStore({ error: r.error }, 502);
    const orders = filterOrders(r.orders, f);
    if (type === "customers") {
      csv = toCsv(
        ["Name", "Phone", "Orders", "Order value (excl. cancelled)", "Last order", "WhatsApp consent (latest order)"],
        customersFromOrders(orders).map((c) => [c.name, c.phone, c.orders, c.value, c.lastOrder, c.consent ? "Yes" : "No"]),
      );
    } else {
      csv = toCsv(
        ["Order ID", "Date (UTC)", "Customer", "Phone", "Area", "Address", "Landmark", "Pincode", "Items", "Subtotal", "Delivery fee", "Cold pack", "COD fee", "Discount", "Total", "Payment type", "Payment status", "Branch", "Assignment", "Coupon", "Source", "WhatsApp consent", "Status", "My share (30%)", "Owner share (70%)", "Notes"],
        orders.map((o) => [o.orderId, o.createdAt, o.customer, o.phone, o.area, o.address, o.landmark, o.pincode, o.items, o.subtotal, o.deliveryFee, o.coldPackFee, o.codFee, o.discount, o.total, o.paymentType, o.paymentStatus, o.branch, o.assignmentMethod, o.coupon, o.source, o.whatsappConsent ? "Yes" : "No", o.status, o.myShare, o.ownerShare, o.notes]),
      );
    }
  }
  const name = `abglow-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(csv, { headers: { ...noStore, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` } });
}
