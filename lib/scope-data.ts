import "server-only";
import type { Session } from "./auth";
import { fetchOrders, type OrderRecord } from "./admin-data";
import { fetchCustomers, fetchEnquiries, fetchFollowUps, type Customer, type Enquiry, type FollowUp } from "./crm";
import { applyScope, scopeOf } from "./scope";
import { OWNER_ID, OWNER_NAME, getStaffCached } from "./staff";

export type ScopedData = {
  ok: true;
  orders: OrderRecord[];
  customers: Customer[];
  enquiries: Enquiry[];
  followUps: FollowUp[];
  /** Every customer phone in the Sheet (only used to detect duplicates; never shown). */
  allCustomerPhones: Set<string>;
};

/** Load all CRM records and filter them to what this session may see. Fails if any read fails. */
export async function loadScoped(session: Session): Promise<ScopedData | { ok: false; error: string }> {
  const [o, c, e, f] = await Promise.all([fetchOrders(), fetchCustomers(), fetchEnquiries(), fetchFollowUps()]);
  const err = [!o.ok && o.error, !c.ok && c.error, !e.ok && e.error, !f.ok && f.error].filter(Boolean)[0];
  if (err || !o.ok || !c.ok || !e.ok || !f.ok) return { ok: false, error: String(err || "Could not load data") };
  const scoped = applyScope(scopeOf(session), { orders: o.orders, customers: c.items, enquiries: e.items, followUps: f.items });
  return { ok: true, ...scoped, allCustomerPhones: new Set(c.items.map((x) => x.phone)) };
}

/**
 * Who this user may assign work to.
 * Owner: anyone active. Operator: themselves, the owner, and operators of the same branch.
 */
export async function assignableFor(session: Session): Promise<{ id: string; name: string }[]> {
  const list = ((await getStaffCached()) || []).filter((s) => s.active);
  const owner = { id: OWNER_ID, name: OWNER_NAME };
  if (session.role === "owner") return [owner, ...list.map((s) => ({ id: s.id, name: s.name }))];
  return [owner, ...list.filter((s) => s.id === session.uid || (session.branchId && s.branchId === session.branchId)).map((s) => ({ id: s.id, name: s.name }))];
}

type Res<T, K extends string> = ({ ok: true } & Record<K, T[]>) | { ok: false; error: string };

/**
 * Same shapes as fetchOrders/fetchCustomers/fetchEnquiries/fetchFollowUps, but filtered
 * to this session. For branch logins, if any list fails to load, all fail (fail closed).
 */
export async function scopedLists(session: Session): Promise<{
  o: Res<OrderRecord, "orders">;
  c: Res<Customer, "items">;
  e: Res<Enquiry, "items">;
  f: Res<FollowUp, "items">;
}> {
  const [o, c, e, f] = await Promise.all([fetchOrders(), fetchCustomers(), fetchEnquiries(), fetchFollowUps()]);
  if (session.role === "owner") return { o, c, e, f };
  if (!o.ok || !c.ok || !e.ok || !f.ok) {
    const error = [!o.ok && o.error, !c.ok && c.error, !e.ok && e.error, !f.ok && f.error].filter(Boolean)[0] as string;
    const bad = { ok: false as const, error };
    return { o: bad, c: bad, e: bad, f: bad };
  }
  const s = applyScope(scopeOf(session), { orders: o.orders, customers: c.items, enquiries: e.items, followUps: f.items });
  return { o: { ok: true, orders: s.orders }, c: { ok: true, items: s.customers }, e: { ok: true, items: s.enquiries }, f: { ok: true, items: s.followUps } };
}
