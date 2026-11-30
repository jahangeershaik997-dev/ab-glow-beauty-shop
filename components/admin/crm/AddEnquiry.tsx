"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdmin, useAdminApi } from "../AdminContext";
import { Card, inputCls, labelCls } from "../ui";

const SOURCES = ["Instagram", "WhatsApp", "Walk-in", "Phone call", "Other"];

export function AddEnquiry({ staff }: { staff: { id: string; name: string }[] }) {
  const api = useAdminApi();
  const router = useRouter();
  const { uid } = useAdmin();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", source: "Instagram", message: "", assignedTo: uid, nextAction: "", nextActionAt: "", marketingConsent: false });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open) return <button className="btn-gold-sm" onClick={() => setOpen(true)}>Add enquiry</button>;
  return (
    <Card className="w-full">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMsg("");
          const r = await api<{ id: string }>("/api/admin/enquiries", "POST", f);
          setBusy(false);
          if (r.ok) router.push(`/admin/enquiries/${r.data.id}`);
          else setMsg(r.error);
        }}
      >
        <label>
          <span className={labelCls}>Source</span>
          <select className={inputCls} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>
            {SOURCES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          <span className={labelCls}>Assigned to</span>
          <select className={inputCls} value={f.assignedTo} onChange={(e) => setF({ ...f, assignedTo: e.target.value })}>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label><span className={labelCls}>Name</span><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label><span className={labelCls}>Mobile (if known)</span><input className={inputCls} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <label className="sm:col-span-2"><span className={labelCls}>What did they ask?</span><textarea className={inputCls} rows={2} maxLength={600} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
        <label><span className={labelCls}>Next action</span><input className={inputCls} maxLength={200} value={f.nextAction} onChange={(e) => setF({ ...f, nextAction: e.target.value })} placeholder="e.g. Send price list" /></label>
        <label><span className={labelCls}>By (India time)</span><input type="datetime-local" className={inputCls} value={f.nextActionAt} onChange={(e) => setF({ ...f, nextActionAt: e.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="h-4 w-4 accent-gold" checked={f.marketingConsent} onChange={(e) => setF({ ...f, marketingConsent: e.target.checked })} />
          They agreed to receive offers on WhatsApp (tick only if they said yes)
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button className="btn-gold-sm" disabled={busy}>{busy ? "Saving…" : "Save enquiry"}</button>
          <button type="button" className="text-sm text-muted underline" onClick={() => setOpen(false)}>Cancel</button>
          {msg && <span className="text-sm text-red-300" role="alert">{msg}</span>}
        </div>
      </form>
    </Card>
  );
}

export function ImportLeads() {
  const api = useAdminApi();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <div className="flex items-center gap-2">
      <button
        className="rounded-full border border-white/15 px-3.5 py-2 text-sm"
        onClick={async () => {
          const r = await api<{ imported: number }>("/api/admin/enquiries/import", "POST", {});
          setMsg(r.ok ? `Imported ${r.data.imported} earlier website sign-ups.` : r.error);
          if (r.ok) router.refresh();
        }}
      >
        Import earlier website sign-ups
      </button>
      {msg && <span className="text-xs text-cream/80">{msg}</span>}
    </div>
  );
}
