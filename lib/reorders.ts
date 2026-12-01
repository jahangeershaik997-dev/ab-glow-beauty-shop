import type { OrderRecord } from "./admin-data";
import type { Customer } from "./crm";

/** Days after the last order when a customer is likely to need a refill (a 50 g jar). */
export const REORDER_FROM_DAYS = 30;
export const REORDER_UNTIL_DAYS = 60;

export type ReorderRow = {
  phone: string;
  name: string;
  lastOrderId: string;
  lastAt: string;
  days: number;
  items: string;
  orders: number;
  /** Marketing (offers) consent recorded for this customer. Reminders are only prepared when Yes. */
  canMessage: boolean;
  lapsed: boolean;
};

/**
 * Customers whose most recent order (not cancelled) was 30–60 days ago ("due"), or longer
 * ("lapsed"). Uses order dates only; nothing is sent automatically.
 */
export function reorderList(orders: OrderRecord[], customers: Customer[], now = Date.now()): ReorderRow[] {
  const byPhone = new Map<string, OrderRecord[]>();
  for (const o of orders) {
    if (o.status === "Cancelled" || !o.phone || !o.createdAt) continue;
    const list = byPhone.get(o.phone) || [];
    list.push(o);
    byPhone.set(o.phone, list);
  }
  const consent = new Map(customers.map((c) => [c.phone, c.marketingConsent === "Yes"]));
  const rows: ReorderRow[] = [];
  for (const [phone, list] of byPhone) {
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const last = list[0];
    const days = Math.floor((now - Date.parse(last.createdAt)) / 86400000);
    if (days < REORDER_FROM_DAYS) continue;
    rows.push({
      phone,
      name: last.customer || customers.find((c) => c.phone === phone)?.name || "",
      lastOrderId: last.orderId,
      lastAt: last.createdAt,
      days,
      items: last.itemLines.map((i) => i.name).join(", ") || last.items || "",
      orders: list.length,
      canMessage: consent.get(phone) === true,
      lapsed: days > REORDER_UNTIL_DAYS,
    });
  }
  return rows.sort((a, b) => Number(a.lapsed) - Number(b.lapsed) || a.days - b.days);
}

export function reorderMessage(r: ReorderRow, shopUrl: string) {
  const first = (r.name || "").split(" ")[0];
  return `Hi ${first || "there"}, this is AB Glow. It's been about ${Math.round(r.days / 7)} weeks since your ${r.items || "AB Glow cream"}. Running low? Reply here to reorder, or order at ${shopUrl}/shop. (Reply STOP to stop offers.)`;
}
