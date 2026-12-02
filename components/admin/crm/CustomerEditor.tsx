"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmtIST, useAdminApi } from "../AdminContext";
import { Card, inputCls, labelCls } from "../ui";
import { WhatsAppCompose } from "../WhatsAppCompose";

type Cust = {
  phone: string;
  name: string;
  area: string;
  address: string;
  landmark: string;
  pincode: string;
  preferredBranchId: string;
  orderUpdatesConsent: "Yes" | "No";
  marketingConsent: "Yes" | "No";
  consentUpdatedAt: string;
  notes: string;
  tags: string[];
  version: number;
};

const TAGS = ["VIP", "Wholesale", "Influencer", "Complaint", "Do not disturb"];

export function CustomerEditor({ customer, branches }: { customer: Cust; branches: { id: string; name: string }[] }) {
  const api = useAdminApi();
  const router = useRouter();
  const [c, setC] = useState(customer);
  const [f, setF] = useState(customer);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(changes: Record<string, unknown>, label: string) {
    setBusy(true);
    setMsg(null);
    const r = await api<{ customer: Cust }>(`/api/admin/customers/${c.phone}`, "PATCH", { expectedVersion: c.version, ...changes });
    setBusy(false);
    if (r.ok) {
      setC(r.data.customer);
      setF(r.data.customer);
      setMsg({ ok: true, t: `Saved: ${label}.` });
      router.refresh();
      return true;
    }
    setMsg({ ok: false, t: r.status === 409 ? `${r.error} Your edits were not saved.` : r.error });
    return false;
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Details</p>
        <WhatsAppCompose
          phone={c.phone}
          initial={`Hi ${c.name.split(" ")[0] || ""}, this is AB Glow. `}
          consentNote={c.marketingConsent === "Yes" ? undefined : "No marketing consent: only message about their order or enquiry."}
        />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label><span className={labelCls}>Name</span><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label><span className={labelCls}>Area</span><input className={inputCls} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} /></label>
        <label className="sm:col-span-2"><span className={labelCls}>Address</span><input className={inputCls} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
        <label><span className={labelCls}>Landmark</span><input className={inputCls} value={f.landmark} onChange={(e) => setF({ ...f, landmark: e.target.value })} /></label>
        <label><span className={labelCls}>Pincode</span><input className={inputCls} inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value })} /></label>
        <label>
          <span className={labelCls}>Preferred branch</span>
          <select className={inputCls} value={f.preferredBranchId} onChange={(e) => setF({ ...f, preferredBranchId: e.target.value })}>
            <option value="">Not set</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4">
        <span className={labelCls}>Tags</span>
        <div className="mt-1 flex flex-wrap gap-2">
          {TAGS.map((t) => {
            const on = (f.tags || []).includes(t);
            return (
              <button key={t} type="button" aria-pressed={on} onClick={() => setF({ ...f, tags: on ? f.tags.filter((x) => x !== t) : [...(f.tags || []), t] })}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-gold bg-gold text-ink" : "border-line/20 text-cream/80"}`}>
                {t}
              </button>
            );
          })}
        </div>
      </div>
      <fieldset className="mt-4 space-y-2 rounded-lg border border-line/10 p-3 text-sm">
        <legend className="px-1 text-xs text-muted">Consent (last changed {fmtIST(c.consentUpdatedAt)})</legend>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-gold" checked={f.orderUpdatesConsent === "Yes"} onChange={(e) => setF({ ...f, orderUpdatesConsent: e.target.checked ? "Yes" : "No" })} /> Order updates on WhatsApp</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-gold" checked={f.marketingConsent === "Yes"} onChange={(e) => setF({ ...f, marketingConsent: e.target.checked ? "Yes" : "No" })} /> Offers and marketing messages</label>
        <p className="text-xs text-muted">Only change these when the customer tells you. Untick immediately if they ask to stop.</p>
      </fieldset>
      <button
        className="btn-gold-sm mt-3"
        disabled={busy}
        onClick={() =>
          save(
            { name: f.name, area: f.area, address: f.address, landmark: f.landmark, pincode: f.pincode, preferredBranchId: f.preferredBranchId, orderUpdatesConsent: f.orderUpdatesConsent, marketingConsent: f.marketingConsent, tags: f.tags || [] },
            "details",
          )
        }
      >
        {busy ? "Saving…" : "Save details"}
      </button>

      <div className="mt-6">
        <p className={labelCls}>Internal notes (staff only)</p>
        {c.notes ? <pre className="mt-1 whitespace-pre-wrap font-sans text-sm text-cream/85">{c.notes}</pre> : <p className="mt-1 text-sm text-muted">No notes yet.</p>}
        <div className="mt-2 flex gap-2">
          <input className={inputCls} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" />
          <button className="btn-gold-sm shrink-0" disabled={busy || !note.trim()} onClick={async () => { if (await save({ note }, "note")) setNote(""); }}>Add</button>
        </div>
      </div>
      {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.t}</p>}
    </Card>
  );
}
