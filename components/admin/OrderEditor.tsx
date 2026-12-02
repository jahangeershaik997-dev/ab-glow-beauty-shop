"use client";
import { site } from "@/config/site";
import { ProcessFlow } from "./ProcessFlow";

import { useState } from "react";
import type { OrderRecord } from "@/lib/admin-data";
import { inr } from "@/lib/format";
import { useAdminApi } from "./AdminContext";
import { Badge, Card, inputCls, labelCls, statusTone } from "./ui";
import { WhatsAppCompose } from "./WhatsAppCompose";

const DELIVERY_STEPS = ["New", "Accepted", "Packed", "Dispatched", "Delivered", "Cancelled"];
const PICKUP_STEPS = ["New", "Accepted", "Packed", "Ready for pickup", "Collected", "Cancelled"];

export type PickupInfo = { publicName: string; hours: string; instructions: string; phone: string; address: string; addressApproved: boolean; directions: string | null };

/** Prepared WhatsApp updates. Staff review and press send themselves. */
function templates(o: OrderRecord, pickup: PickupInfo | null): { key: string; label: string; text: string }[] {
  const first = (o.customer || "").split(" ")[0];
  const hi = `Hi ${first || "there"}, this is AB Glow.`;
  const list = [{ key: "accepted", label: "Order confirmed", text: `${hi} Your order ${o.orderId} is confirmed. We'll update you when it's ${o.fulfilment === "pickup" ? "ready for pickup" : "on the way"}.` }];
  if (o.fulfilment === "pickup" && pickup) {
    const where = pickup.addressApproved && pickup.address ? pickup.address : "the pickup location (we'll share the exact spot here)";
    list.push({
      key: "ready",
      label: "Ready for pickup",
      text: `${hi} Your order ${o.orderId} is packed and ready to collect from ${pickup.publicName}, ${where}.\nPickup hours: ${pickup.hours}\n${pickup.instructions}${pickup.directions ? `\nDirections: ${pickup.directions}` : ""}\nPlease bring your order number. Total to pay: ₹${o.total.toLocaleString("en-IN")}${o.paymentStatus === "Paid online" ? " (already paid)" : ""}.`,
    });
    list.push({ key: "collected", label: "Thanks for collecting", text: `${hi} Thank you for collecting order ${o.orderId}. Please keep the cream refrigerated.` });
  } else {
    list.push({ key: "dispatched", label: "Out for delivery", text: `${hi} Your order ${o.orderId} is on the way, packed with an ice pack.` });
    list.push({ key: "delivered", label: "Delivered", text: `${hi} Your order ${o.orderId} has been delivered. Please refrigerate the cream. Thank you!` });
  }
  if (o.status === "Delivered" || o.status === "Collected")
    list.push({
      key: "review",
      label: "Ask for a review",
      text: site.reviewUrl
        ? `${hi} We hope you're enjoying your AB Glow cream! If you have a minute, a quick Google review helps us a lot: ${site.reviewUrl}\nThank you!`
        : `${hi} We hope you're enjoying your AB Glow cream! We'd love to hear how you like it. Just reply here. Thank you!`,
    });
  list.push({
    key: "paid",
    label: "Payment received",
    text: `${hi} ✅ We have received your payment of ₹${o.total.toLocaleString("en-IN")} for order ${o.orderId}. Thank you!`,
  });
  if ((o.paymentStatus || "Unpaid") === "Unpaid" && o.status !== "Cancelled")
    list.push({
      key: "remind",
      label: "Payment reminder",
      text: `${hi} Gentle reminder: ₹${o.total.toLocaleString("en-IN")} is pending for order ${o.orderId}. You can pay by UPI to ${site.upi.id}. Please ignore if already paid. Thank you!`,
    });
  list.push({
    key: "upi",
    label: "Pay by UPI (request)",
    text: `${hi} Your order ${o.orderId} total is ₹${o.total.toLocaleString("en-IN")}. You can pay by UPI to ${site.upi.id} (${site.upi.name}) and send us the screenshot here. Thank you!`,
  });
  return list;
}
const PAYMENTS = ["Unpaid", "Paid online", "Collected", "Refunded"];

type Audit = Record<string, string>;

export function OrderEditor({
  initial,
  branchOptions,
  audit: initialAudit,
  auditError,
  pickup = null,
}: {
  pickup?: PickupInfo | null;
  initial: OrderRecord;
  branchOptions: { id: string; name: string }[];
  audit: Audit[];
  auditError: string;
}) {
  const api = useAdminApi();
  const [o, setO] = useState(initial);
  const [audit, setAudit] = useState(initialAudit);
  const [msg, setMsg] = useState<{ tone: "ok" | "err" | "conflict"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [readyOk, setReadyOk] = useState(false);
  const [tpl, setTpl] = useState("");
  const steps = o.fulfilment === "pickup" ? PICKUP_STEPS : DELIVERY_STEPS;
  const tpls = templates(o, pickup);
  const [branchId, setBranchId] = useState(o.branchId);
  const [reason, setReason] = useState("");
  const [conflict, setConflict] = useState<OrderRecord | null>(null);

  async function save(changes: Record<string, unknown>, label: string) {
    setBusy(true);
    setMsg(null);
    const r = await api<{ order: OrderRecord }>(`/api/admin/orders/${encodeURIComponent(o.orderId)}`, "PATCH", { expectedVersion: o.version, ...changes });
    setBusy(false);
    if (r.ok) {
      setO(r.data.order);
      setBranchId(r.data.order.branchId);
      setConflict(null);
      setMsg({ tone: "ok", text: `Saved: ${label}.` });
      const a = await api<{ audit: Audit[] }>(`/api/admin/orders/${encodeURIComponent(o.orderId)}`, "GET");
      if (a.ok) setAudit(a.data.audit);
      return true;
    }
    if (r.status === 409) {
      setConflict((r.data.current as OrderRecord) || null);
      setMsg({ tone: "conflict", text: r.error });
    } else setMsg({ tone: "err", text: r.error });
    return false;
  }

  const time = (t: string) => (t ? new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "");

  return (
    <>
    <div className="mb-4"><ProcessFlow steps={steps} current={o.status} /></div>
    <div className="mb-4 flex flex-wrap gap-2">
      <a className="btn-gold-sm" href={`/admin/print/${encodeURIComponent(o.orderId)}`} target="_blank" rel="noopener">Print bill</a>
      <a className="rounded-full border border-line/20 px-4 py-2 text-sm font-semibold text-cream" href={`/admin/print/${encodeURIComponent(o.orderId)}?type=slip`} target="_blank" rel="noopener">Delivery slip</a>
    </div>
    <div className="grid gap-4 md:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {msg && (
          <div
            role="status"
            className={`rounded-lg border p-3 text-sm ${msg.tone === "ok" ? "border-emerald-400/40 text-emerald-700" : "border-red-400/40 text-red-700"}`}
          >
            {msg.text}
            {conflict && (
              <div className="mt-2 text-cream/80">
                Latest saved version: status <strong>{conflict.status}</strong>, payment <strong>{conflict.paymentStatus}</strong>, branch{" "}
                <strong>{conflict.branch || "To confirm"}</strong>. Your change was not saved.
                <button
                  className="ml-2 underline"
                  onClick={() => {
                    setO(conflict);
                    setBranchId(conflict.branchId);
                    setConflict(null);
                    setMsg(null);
                  }}
                >
                  Load latest version
                </button>
              </div>
            )}
          </div>
        )}

        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone(o.status)}>{o.status}</Badge>
            <Badge tone={o.paymentStatus === "Paid online" || o.paymentStatus === "Collected" ? "green" : "muted"}>{o.paymentStatus}</Badge>
            <span className="text-xs text-muted">Placed {time(o.createdAt) || o.dateTime} · version {o.version}</span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className={labelCls}>Customer</p>
              <p className="mt-1">{o.customer}</p>
              <p className="text-sm text-cream/80">
                <a className="text-gold" href={`tel:+91${o.phone}`}>+91 {o.phone}</a> ·{" "}
                <a className="text-gold" href={`https://wa.me/91${o.phone}`} target="_blank" rel="noopener">WhatsApp</a>
              </p>
              <p className="mt-1 text-xs text-muted">WhatsApp updates consent: {o.whatsappConsent ? "Yes" : "No"}</p>
            </div>
            <div>
              <p className={labelCls}>Delivery address</p>
              <p className="mt-1 whitespace-pre-line text-sm">{o.address}</p>
              <p className="text-sm text-cream/70">{[o.area, o.landmark && `Landmark: ${o.landmark}`, o.pincode].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
        </Card>

        <Card>
          <p className={labelCls}>Items</p>
          <ul className="mt-2 divide-y divide-line/5 text-sm">
            {o.itemLines.map((l, i) => (
              <li key={i} className="flex justify-between py-1.5">
                <span>{l.name} {l.size} × {l.qty}</span>
                {l.total ? <span className="tabular-nums">{inr(l.total)}</span> : null}
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-line/10 pt-3 text-sm">
            {[
              ["Subtotal", o.subtotal],
              ["Delivery fee", o.deliveryFee],
              ...(o.fulfilment === "pickup" ? [["Pickup charge", o.pickupFee]] : []),
              ["Cold pack", o.coldPackFee],
              ["COD fee", o.codFee],
              ["Discount" + (o.coupon ? ` (${o.coupon})` : ""), -o.discount],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between text-cream/80"><dt>{k}</dt><dd className="tabular-nums">{(v as number) < 0 ? "−" + inr(-(v as number)) : inr(Math.abs(v as number))}</dd></div>
            ))}
            <div className="flex justify-between pt-1 font-semibold"><dt>Total</dt><dd className="tabular-nums">{inr(o.total)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-muted">
            Payment method: {o.paymentType}{o.paymentId ? ` · Razorpay ${o.paymentId}` : ""} · Source: {o.source || "unknown"}
          </p>
          <p className="mt-1 text-xs text-muted">Recorded shares: you {inr(o.myShare)} · owner {inr(o.ownerShare)} (30%/70% of total)</p>
        </Card>

        <Card>
          <p className={labelCls}>Internal notes (not visible to the customer)</p>
          {o.notes ? <pre className="mt-2 whitespace-pre-wrap font-sans text-sm text-cream/85">{o.notes}</pre> : <p className="mt-2 text-sm text-muted">No notes yet.</p>}
          <textarea className={`${inputCls} mt-3`} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" />
          <button
            className="btn-gold-sm mt-2"
            disabled={busy || !note.trim()}
            onClick={async () => {
              if (await save({ note }, "note added")) setNote("");
            }}
          >
            Add note
          </button>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <p className={labelCls}>Fulfilment</p>
          <p className="mt-1 text-sm">{o.fulfilment === "pickup" ? `Collect from ${o.branch}` : `Delivery${o.branch ? ` from ${o.branch}` : ""}`}</p>
          <label className={`${labelCls} mt-4`} htmlFor="st">{o.fulfilment === "pickup" ? "Pickup status" : "Delivery status"}</label>
          <select
            id="st"
            className={`${inputCls} mt-1`}
            value={o.status}
            disabled={busy}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "Ready for pickup" && !readyOk) {
                setMsg({ tone: "err", text: "Tick the readiness confirmation below first." });
                e.target.value = o.status;
                return;
              }
              save({ status: v, ...(v === "Ready for pickup" ? { readyConfirmed: true } : {}) }, `status → ${v}`);
            }}
          >
            {steps.map((s) => <option key={s}>{s}</option>)}
            {!steps.includes(o.status) && <option>{o.status}</option>}
          </select>
          {o.fulfilment === "pickup" && o.status !== "Ready for pickup" && o.status !== "Collected" && o.status !== "Cancelled" && (
            <label className="mt-3 flex items-start gap-2 text-xs text-cream/85">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-gold" checked={readyOk} onChange={(e) => setReadyOk(e.target.checked)} />
              I confirm this order is in stock, packed and in the fridge at the pickup point. (Needed before &ldquo;Ready for pickup&rdquo;.)
            </label>
          )}
          <label className={`${labelCls} mt-4`} htmlFor="ps">Payment status</label>
          <select id="ps" className={`${inputCls} mt-1`} value={o.paymentStatus} disabled={busy} onChange={(e) => save({ paymentStatus: e.target.value }, `payment → ${e.target.value}`)}>
            {PAYMENTS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <p className="mt-2 text-xs text-muted">
            Set &ldquo;Collected&rdquo; only when you have actually received the money (e.g. cash on delivery handed over). Marking an order
            Delivered does not change payment status.
          </p>
        </Card>

        <Card>
          <p className={labelCls}>Serving branch</p>
          <p className="mt-1 text-sm">{o.branch || <span className="text-gold">To confirm</span>}</p>
          <p className="mt-1 text-xs text-muted">How assigned: {o.assignmentMethod}{o.assignmentNote ? ` — ${o.assignmentNote}` : ""}</p>
          {branchOptions.length ? (
            <>
              <select className={`${inputCls} mt-3`} value={branchId} onChange={(e) => setBranchId(e.target.value)} disabled={busy}>
                <option value="">Choose a branch</option>
                {branchOptions.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <input className={`${inputCls} mt-2`} placeholder="Reason (optional)" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
              <button
                className="btn-gold-sm mt-2"
                disabled={busy || !branchId || branchId === o.branchId}
                onClick={async () => {
                  if (await save({ branchId, reason }, "branch reassigned")) setReason("");
                }}
              >
                Reassign
              </button>
              <p className="mt-2 text-xs text-muted">Only branches in this pincode&apos;s delivery zone are listed.</p>
            </>
          ) : (
            <p className="mt-2 text-xs text-muted">Only the owner can move an order to another branch.</p>
          )}
        </Card>

        <Card>
          <p className={labelCls}>Message the customer</p>
          <select className={`${inputCls} mt-2`} value={tpl} onChange={(e) => setTpl(e.target.value)}>
            <option value="">Choose a prepared message</option>
            {tpls.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
          {tpl && (
            <div className="mt-2" key={tpl}>
              <WhatsAppCompose
                phone={o.phone}
                initial={tpls.find((t) => t.key === tpl)!.text}
                consentNote={o.whatsappConsent ? undefined : "This customer did not tick WhatsApp order updates. Message only if needed for this order."}
              />
            </div>
          )}
          <p className="mt-2 text-xs text-muted">Opens WhatsApp with the message filled in. Nothing is sent automatically.</p>
        </Card>

        <Card>
          <p className={labelCls}>History</p>
          {auditError && <p className="mt-2 text-xs text-red-700">Could not load history: {auditError}</p>}
          {!audit.length && !auditError && <p className="mt-2 text-sm text-muted">No changes yet.</p>}
          <ol className="mt-2 space-y-2 text-xs">
            {[...audit].reverse().map((a, i) => (
              <li key={i} className="border-l border-gold/40 pl-2">
                <span className="text-muted">{time(a.at)} · {a.actor}</span>
                <br />
                {a.field === "note" ? `Note: ${a.to}` : `${a.field}: ${a.from || "—"} → ${a.to}`}
                {a.note ? ` (${a.note})` : ""}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
    </>
  );
}
