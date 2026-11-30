import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, sheetFailure, storageMissing } from "@/lib/admin-api";
import { PAYMENT_STATUSES, fetchOrders, normalizeOrder, statusesFor } from "@/lib/admin-data";
import { eligibleBranches, zoneForPincode } from "@/lib/delivery";
import { callSheet } from "@/lib/sheet";
import { loadStoreFresh } from "@/lib/store";
import { canSeeOrder, scopeOf } from "@/lib/scope";
import { refreshCrm } from "@/lib/snapshot";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const id = decodeURIComponent((await params).id);
  const [orders, audit] = await Promise.all([fetchOrders(), callSheet<{ audit: unknown[] }>("listAudit", { entity: "order", entityId: id })]);
  if (!orders.ok) return jsonNoStore({ error: orders.error }, 502);
  const order = orders.orders.find((o) => o.orderId === id);
  // Another branch's order looks exactly like a missing one.
  if (!order || !canSeeOrder(order, scopeOf(g.session))) return jsonNoStore({ error: "Order not found." }, 404);
  return jsonNoStore({ ok: true, order, audit: audit.ok ? audit.audit : [], auditError: audit.ok ? null : audit.error });
}

/**
 * Update status / payment status / branch / add a note.
 * The client must send the version it last loaded; the Sheet rejects stale edits.
 */
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const id = decodeURIComponent((await params).id);
  const b = (await req.json().catch(() => null)) as {
    expectedVersion?: number;
    status?: string;
    paymentStatus?: string;
    branchId?: string;
    reason?: string;
    note?: string;
    /** Required to set "Ready for pickup": staff confirm stock, packing and refrigeration. */
    readyConfirmed?: boolean;
  } | null;
  if (!b || !Number.isInteger(b.expectedVersion)) return jsonNoStore({ error: "Reload the order and try again." }, 400);

  const changes: Record<string, unknown> = {};
  // Load the order once to check its fulfilment method and (for branch logins) scope.
  const all = await fetchOrders();
  if (!all.ok) return jsonNoStore({ error: `Not saved: ${all.error}` }, 502);
  const current = all.orders.find((o) => o.orderId === id);
  if (!current || !canSeeOrder(current, scopeOf(g.session))) return jsonNoStore({ error: "Order not found." }, 404);
  if (b.status !== undefined) {
    if (!statusesFor(current.fulfilment).includes(b.status))
      return jsonNoStore({ error: `"${b.status}" is not a step for a ${current.fulfilment} order.` }, 400);
    if (b.status === "Ready for pickup" && b.status !== current.status) {
      if (b.readyConfirmed !== true)
        return jsonNoStore({ error: "Confirm the order is in stock, packed and refrigerated at the pickup point before marking it ready." }, 400);
      changes.note = [changes.note, "Readiness confirmed: in stock, packed and refrigerated at the pickup point."].filter(Boolean).join(" ");
    }
    changes.status = b.status;
  }
  if (b.paymentStatus !== undefined) {
    if (!(PAYMENT_STATUSES as readonly string[]).includes(b.paymentStatus)) return jsonNoStore({ error: "Invalid payment status." }, 400);
    changes.paymentStatus = b.paymentStatus;
  }
  if (b.note !== undefined) {
    const note = String(b.note).trim().slice(0, 500);
    if (note) changes.note = [note, changes.note].filter(Boolean).join(" ");
  }
  // Branch logins may not move orders; pickup orders stay at their pickup point.
  if (g.session.role !== "owner" && b.branchId !== undefined) return jsonNoStore({ error: "Only the owner can move an order to another branch." }, 403);
  if (current.fulfilment === "pickup" && b.branchId !== undefined)
    return jsonNoStore({ error: "Pickup orders stay at their pickup point. Cancel and re-place as delivery if needed." }, 400);
  if (b.branchId !== undefined) {
    const [store, orders] = await Promise.all([loadStoreFresh(), fetchOrders()]);
    if (store.error || !orders.ok) return jsonNoStore({ error: "Not saved: could not load current data to validate the branch." }, 502);
    const order = orders.orders.find((o) => o.orderId === id);
    if (!order) return jsonNoStore({ error: "Order not found." }, 404);
    const zone = zoneForPincode(order.pincode, store.settings, store.coverage, store.branches);
    const allowed = eligibleBranches(store.branches, zone);
    const branch = allowed.find((x) => x.id === b.branchId);
    if (!branch)
      return jsonNoStore(
        { error: zone ? `That branch cannot serve pincode ${order.pincode} (${zone} zone).` : `Pincode ${order.pincode} is outside the delivery zones, so it cannot be assigned.` },
        400,
      );
    changes.branchId = branch.id;
    changes.branchName = branch.name;
    changes.reason = String(b.reason || "").trim().slice(0, 200) || "Reassigned in dashboard";
  }
  if (!Object.keys(changes).length) return jsonNoStore({ error: "Nothing to change." }, 400);

  const r = await callSheet<{ order: Record<string, unknown> }>("updateOrder", {
    orderId: id,
    expectedVersion: b.expectedVersion,
    changes,
    actor: g.session.name,
  });
  if (!r.ok && r.conflict) {
    const cur = (r as Record<string, unknown>).order as Record<string, unknown> | undefined;
    return jsonNoStore({ error: r.error, conflict: true, current: cur ? normalizeOrder(cur) : null }, 409);
  }
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshCrm();
  return jsonNoStore({ ok: true, order: normalizeOrder((r as { order: Record<string, unknown> }).order) });
}
