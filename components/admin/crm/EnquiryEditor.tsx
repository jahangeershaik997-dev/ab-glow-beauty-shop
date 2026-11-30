"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmtIST, isoToIstLocal, useAdminApi } from "../AdminContext";
import { Card, inputCls, labelCls } from "../ui";
import { WhatsAppCompose } from "../WhatsAppCompose";

type Enq = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  source: string;
  message: string;
  stage: string;
  assignedTo: string;
  nextAction: string;
  nextActionAt: string;
  customerPhone: string;
  branchId: string;
  marketingConsent: "Yes" | "No";
  notes: string;
  createdBy: string;
  version: number;
  area?: string;
  utm?: string;
  latestUtm?: string;
};

const STAGES = ["New", "Contacted", "Interested", "Converted", "Closed"];

export function EnquiryEditor({
  enquiry,
  staff,
  existingCustomer,
  branches = [],
  isOwner = false,
}: {
  branches?: { id: string; name: string }[];
  isOwner?: boolean;
  enquiry: Enq;
  staff: { id: string; name: string }[];
  existingCustomer: { phone: string; name: string } | null;
}) {
  const api = useAdminApi();
  const router = useRouter();
  const [e, setE] = useState(enquiry);
  const [f, setF] = useState({ ...enquiry, nextActionAt: isoToIstLocal(enquiry.nextActionAt) });
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(changes: Record<string, unknown>, label: string) {
    setBusy(true);
    setMsg(null);
    const r = await api<{ enquiry: Enq }>(`/api/admin/enquiries/${e.id}`, "PATCH", { expectedVersion: e.version, ...changes });
    setBusy(false);
    if (r.ok) {
      setE(r.data.enquiry);
      setF({ ...r.data.enquiry, nextActionAt: isoToIstLocal(r.data.enquiry.nextActionAt) });
      setMsg({ ok: true, t: `Saved: ${label}.` });
      router.refresh();
      return true;
    }
    setMsg({ ok: false, t: r.status === 409 ? `${r.error} Your change was not saved.` : r.error });
    return false;
  }

  return (
    <Card>
      <p className="text-xs text-muted">Received {fmtIST(e.createdAt)} via {e.source}{e.createdBy && e.createdBy !== "website" ? ` · recorded by ${e.createdBy}` : ""}</p>
      {(e.area || e.latestUtm || e.utm) && (
        <p className="mt-1 text-xs text-muted">
          {e.area ? `Area: ${e.area} · ` : ""}
          {(() => {
            const tag = (j?: string) => { try { const t = JSON.parse(j || "{}"); return [t.utm_source, t.utm_medium, t.utm_campaign].filter(Boolean).join(" / "); } catch { return ""; } };
            const first = tag(e.utm), latest = tag(e.latestUtm);
            return `Campaign: ${latest || "none"}${first && first !== latest ? ` (first visit: ${first})` : ""}`;
          })()}
        </p>
      )}
      {e.message && <p className="mt-2 whitespace-pre-line text-sm text-cream/85">{e.message}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label>
          <span className={labelCls}>Stage</span>
          <select className={inputCls} value={f.stage} onChange={(x) => setF({ ...f, stage: x.target.value })}>
            {STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          <span className={labelCls}>Assigned to</span>
          <select className={inputCls} value={f.assignedTo} onChange={(x) => setF({ ...f, assignedTo: x.target.value })}>
            <option value="">Unassigned</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        {isOwner ? (
          <label className="sm:col-span-2">
            <span className={labelCls}>Branch (decides which branch login sees this)</span>
            <select className={inputCls} value={f.branchId} onChange={(x) => setF({ ...f, branchId: x.target.value })}>
              <option value="">Not routed yet (owner only)</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        ) : null}
        <label><span className={labelCls}>Name</span><input className={inputCls} value={f.name} onChange={(x) => setF({ ...f, name: x.target.value })} /></label>
        <label><span className={labelCls}>Mobile</span><input className={inputCls} inputMode="tel" value={f.phone} onChange={(x) => setF({ ...f, phone: x.target.value })} /></label>
        <label><span className={labelCls}>Next action</span><input className={inputCls} maxLength={200} value={f.nextAction} onChange={(x) => setF({ ...f, nextAction: x.target.value })} /></label>
        <label><span className={labelCls}>By (India time)</span><input type="datetime-local" className={inputCls} value={f.nextActionAt} onChange={(x) => setF({ ...f, nextActionAt: x.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="h-4 w-4 accent-gold" checked={f.marketingConsent === "Yes"} onChange={(x) => setF({ ...f, marketingConsent: x.target.checked ? "Yes" : "No" })} />
          Agreed to receive offers on WhatsApp
        </label>
      </div>
      <button
        className="btn-gold-sm mt-3"
        disabled={busy}
        onClick={() =>
          save(
            { ...(isOwner ? { branchId: f.branchId } : {}), stage: f.stage, assignedTo: f.assignedTo, name: f.name, phone: f.phone, nextAction: f.nextAction, nextActionAt: f.nextActionAt, marketingConsent: f.marketingConsent },
            "enquiry",
          )
        }
      >
        {busy ? "Saving…" : "Save"}
      </button>

      <div className="mt-5 rounded-lg border border-white/10 p-3 text-sm">
        {e.customerPhone ? (
          <p>Linked customer: <Link className="text-gold underline" href={`/admin/customers/${e.customerPhone}`}>+91 {e.customerPhone}</Link></p>
        ) : (
          <>
            <p className="text-cream/80">
              {existingCustomer
                ? `A customer with this number already exists (${existingCustomer.name}).`
                : "Not linked to a customer yet. Linking creates a customer record from this enquiry's name and phone."}
            </p>
            <button className="mt-2 rounded-full border border-white/15 px-3.5 py-2" disabled={busy} onClick={() => save({ linkCustomer: true, name: f.name, phone: f.phone }, "linked to customer")}>
              {existingCustomer ? "Link to this customer" : "Create & link customer"}
            </button>
          </>
        )}
      </div>

      <div className="mt-4">
        <WhatsAppCompose
          phone={e.phone}
          initial={`Hi${e.name ? " " + e.name.split(" ")[0] : ""}, thank you for your enquiry with AB Glow. `}
          consentNote={e.marketingConsent === "Yes" ? undefined : "No marketing consent: reply only about what they asked."}
        />
      </div>

      <div className="mt-5">
        <p className={labelCls}>Internal notes</p>
        {e.notes ? <pre className="mt-1 whitespace-pre-wrap font-sans text-sm text-cream/85">{e.notes}</pre> : <p className="mt-1 text-sm text-muted">No notes yet.</p>}
        <div className="mt-2 flex gap-2">
          <input className={inputCls} maxLength={500} value={note} onChange={(x) => setNote(x.target.value)} placeholder="Add a note" />
          <button className="btn-gold-sm shrink-0" disabled={busy || !note.trim()} onClick={async () => { if (await save({ note }, "note")) setNote(""); }}>Add</button>
        </div>
      </div>
      {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.t}</p>}
    </Card>
  );
}
