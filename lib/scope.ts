import "server-only";
import type { Session } from "./auth";
import type { OrderRecord } from "./admin-data";
import type { Customer, Enquiry, FollowUp } from "./crm";

/**
 * Who can see what.
 * - Owner: everything.
 * - Operator: only their branch. Records with no branch yet ("To confirm" orders,
 *   website enquiries) are routed by the owner first.
 * An operator with no branch assigned sees nothing (fails closed).
 *
 * Every admin page and API applies these filters on the server.
 */
export type Scope = { all: true } | { all: false; branchId: string; uid: string };

export function scopeOf(s: Session): Scope {
  if (s.role === "owner") return { all: true };
  return { all: false, branchId: s.branchId || "", uid: s.uid };
}

const noBranch = (sc: Scope) => !sc.all && !sc.branchId;

export function canSeeOrder(o: Pick<OrderRecord, "branchId">, sc: Scope) {
  if (sc.all) return true;
  return !noBranch(sc) && o.branchId === sc.branchId;
}

/** Customers whose preferred branch is theirs, or who ordered from their branch. */
export function canSeeCustomer(c: Pick<Customer, "phone" | "preferredBranchId">, sc: Scope, orders: Pick<OrderRecord, "phone" | "branchId">[]) {
  if (sc.all) return true;
  if (noBranch(sc)) return false;
  return c.preferredBranchId === sc.branchId || orders.some((o) => o.phone === c.phone && o.branchId === sc.branchId);
}

export function canSeeEnquiry(e: Pick<Enquiry, "branchId" | "assignedTo">, sc: Scope) {
  if (sc.all) return true;
  if (noBranch(sc)) return false;
  return e.branchId === sc.branchId || e.assignedTo === sc.uid;
}

export function canSeeFollowUp(
  f: Pick<FollowUp, "assignedTo" | "customerPhone" | "enquiryId">,
  sc: Scope,
  visibleCustomerPhones: Set<string>,
  visibleEnquiryIds: Set<string>,
) {
  if (sc.all) return true;
  if (noBranch(sc)) return false;
  return f.assignedTo === sc.uid || (!!f.customerPhone && visibleCustomerPhones.has(f.customerPhone)) || (!!f.enquiryId && visibleEnquiryIds.has(f.enquiryId));
}

/** Convenience: filter all CRM lists at once. */
export function applyScope(
  sc: Scope,
  data: { orders: OrderRecord[]; customers: Customer[]; enquiries: Enquiry[]; followUps: FollowUp[] },
) {
  if (sc.all) return data;
  const orders = data.orders.filter((o) => canSeeOrder(o, sc));
  const customers = data.customers.filter((c) => canSeeCustomer(c, sc, data.orders));
  const enquiries = data.enquiries.filter((e) => canSeeEnquiry(e, sc));
  const cs = new Set(customers.map((c) => c.phone));
  const es = new Set(enquiries.map((e) => e.id));
  const followUps = data.followUps.filter((f) => canSeeFollowUp(f, sc, cs, es));
  return { orders, customers, enquiries, followUps };
}
