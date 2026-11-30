"use client";

import { useState } from "react";
import type { OrderRecord } from "@/lib/admin-data";
import { inr } from "@/lib/format";
import { useAdminApi } from "./AdminContext";
import { Badge, Card, inputCls, labelCls, statusTone } from "./ui";

const STATUSES = ["New", "Accepted", "Packed", "Dispatched", "Delivered", "Cancelled"];
const PAYMENTS = ["Unpaid", "Paid online", "Collected", "Refunded"];

type Audit = Record<string, string>;

export function OrderEditor({
  initial,
  branchOptions,
  audit: initialAudit,
  auditError,
}: {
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
    <div className="grid gap-4 md:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {msg && (
          <div
            role="status"
            className={`rounded-lg border p-3 text-sm ${msg.tone === "ok" ? "border-emerald-400/40 text-emerald-200" : "border-red-400/40 text-red-200"}`}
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
          <ul className="mt-2 divide-y divide-white/5 text-sm">
            {o.itemLines.map((l, i) => (
              <li key={i} className="flex justify-between py-1.5">
                <span>{l.name} {l.size} × {l.qty}</span>
                {l.total ? <span className="tabular-nums">{inr(l.total)}</span> : null}
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
            {[
              ["Subtotal", o.subtotal],
              ["Delivery fee", o.deliveryFee],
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
          <label className={labelCls} htmlFor="st">Order status</label>
          <select id="st" className={`${inputCls} mt-1`} value={o.status} disabled={busy} onChange={(e) => save({ status: e.target.value }, `status → ${e.target.value}`)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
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
          <p className={labelCls}>History</p>
          {auditError && <p className="mt-2 text-xs text-red-300">Could not load history: {auditError}</p>}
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
  );
}
