import type { OrderRecord } from "./admin-data";

export type CustomerRow = { name: string; phone: string; orders: number; value: number; lastOrder: string; consent: boolean; areas: string[] };

/** Customers are people who placed orders. Anonymous visitors are not tracked. */
export function customersFromOrders(orders: OrderRecord[]): CustomerRow[] {
  const map = new Map<string, CustomerRow>();
  const sorted = [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const o of sorted) {
    if (!o.phone) continue;
    const c = map.get(o.phone) || { name: o.customer, phone: o.phone, orders: 0, value: 0, lastOrder: "", consent: false, areas: [] };
    c.orders += 1;
    if (o.status !== "Cancelled") c.value += o.total;
    c.name = o.customer || c.name;
    c.lastOrder = o.createdAt || c.lastOrder;
    c.consent = o.whatsappConsent; // latest order's choice wins
    if (o.area && !c.areas.includes(o.area)) c.areas.push(o.area);
    map.set(o.phone, c);
  }
  return [...map.values()].sort((a, b) => b.lastOrder.localeCompare(a.lastOrder));
}

export function byBranch(orders: OrderRecord[]) {
  const m = new Map<string, { branch: string; count: number; value: number; delivered: number; pending: number; cancelled: number; myShare: number; ownerShare: number }>();
  for (const o of orders) {
    const k = o.branch || "To confirm";
    const r = m.get(k) || { branch: k, count: 0, value: 0, delivered: 0, pending: 0, cancelled: 0, myShare: 0, ownerShare: 0 };
    r.count += 1;
    if (o.status === "Cancelled") r.cancelled += 1;
    else {
      r.value += o.total;
      r.myShare += o.myShare;
      r.ownerShare += o.ownerShare;
    }
    if (o.status === "Delivered") r.delivered += 1;
    if (["New", "Accepted", "Packed", "Dispatched"].includes(o.status)) r.pending += 1;
    m.set(k, r);
  }
  return [...m.values()].sort((a, b) => b.value - a.value);
}
