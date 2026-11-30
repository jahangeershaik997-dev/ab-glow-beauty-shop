"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmtIST, isoToIstLocal, useAdmin, useAdminApi } from "../AdminContext";
import { Badge, Card, inputCls, labelCls } from "../ui";
import { WhatsAppCompose } from "../WhatsAppCompose";

export type FU = {
  id: string;
  dueAt: string;
  assignedTo: string;
  note: string;
  status: string;
  customerPhone: string;
  enquiryId: string;
  createdBy: string;
  version: number;
  bucket: "overdue" | "today" | "upcoming" | "closed";
  // display helpers resolved on the server
  who?: string;
  phone?: string;
  marketingConsent?: string;
};

export function NewFollowUp({
  staff,
  customerPhone = "",
  enquiryId = "",
}: {
  staff: { id: string; name: string }[];
  customerPhone?: string;
  enquiryId?: string;
}) {
  const api = useAdminApi();
  const router = useRouter();
  const { uid } = useAdmin();
  const [open, setOpen] = useState(false);
  const tomorrow10 = (() => {
    const d = new Date(Date.now() + 86400000 + 330 * 60000);
    return d.toISOString().slice(0, 10) + "T10:00";
  })();
  const [f, setF] = useState({ dueAt: tomorrow10, assignedTo: uid, note: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open) return <button className="btn-outline min-h-[40px] px-4 text-sm" onClick={() => setOpen(true)}>Add follow-up</button>;
  return (
    <form
      className="grid gap-3 rounded-lg border border-white/10 p-3 sm:grid-cols-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg("");
        const r = await api("/api/admin/followups", "POST", { ...f, customerPhone, enquiryId });
        setBusy(false);
        if (r.ok) {
          setOpen(false);
          setF({ ...f, note: "" });
          router.refresh();
        } else setMsg(r.error);
      }}
    >
      <label><span className={labelCls}>Due (India time)</span><input type="datetime-local" className={inputCls} value={f.dueAt} onChange={(e) => setF({ ...f, dueAt: e.target.value })} required /></label>
      <label>
        <span className={labelCls}>Assigned to</span>
        <select className={inputCls} value={f.assignedTo} onChange={(e) => setF({ ...f, assignedTo: e.target.value })}>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="sm:col-span-3"><span className={labelCls}>What to do</span><input className={inputCls} maxLength={500} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. Ask how Golden Edition is working, offer reorder" required /></label>
      <div className="flex items-center gap-3 sm:col-span-3">
        <button className="btn-gold-sm" disabled={busy}>{busy ? "Saving…" : "Save follow-up"}</button>
        <button type="button" className="text-sm text-muted underline" onClick={() => setOpen(false)}>Cancel</button>
        {msg && <span className="text-sm text-red-300" role="alert">{msg}</span>}
      </div>
    </form>
  );
}

export function FollowUpItem({ f, staff, showLink = true }: { f: FU; staff: { id: string; name: string }[]; showLink?: boolean }) {
  const api = useAdminApi();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [resched, setResched] = useState(false);
  const [due, setDue] = useState(isoToIstLocal(f.dueAt));
  const name = (id: string) => staff.find((s) => s.id === id)?.name || id || "Unassigned";
  async function save(changes: Record<string, unknown>) {
    setBusy(true);
    setMsg("");
    const r = await api(`/api/admin/followups/${f.id}`, "PATCH", { expectedVersion: f.version, ...changes });
    setBusy(false);
    if (r.ok) router.refresh();
    else setMsg(r.status === 409 ? `${r.error}` : r.error);
  }
  const tone = f.bucket === "overdue" ? "red" : f.bucket === "today" ? "gold" : f.bucket === "closed" ? "muted" : "blue";
  return (
    <Card className="!p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm text-cream">{f.note}</p>
          <p className="mt-1 text-xs text-muted">
            Due {fmtIST(f.dueAt)} · {name(f.assignedTo)}
            {showLink && f.who ? (
              <>
                {" · "}
                <a className="text-gold underline" href={f.customerPhone ? `/admin/customers/${f.customerPhone}` : `/admin/enquiries/${f.enquiryId}`}>{f.who}</a>
              </>
            ) : null}
          </p>
        </div>
        <Badge tone={tone}>{f.status === "Open" ? (f.bucket === "overdue" ? "Overdue" : f.bucket === "today" ? "Today" : "Upcoming") : f.status}</Badge>
      </div>
      {f.status === "Open" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn-gold-sm" disabled={busy} onClick={() => save({ status: "Done" })}>Mark done</button>
          <button className="rounded-full border border-white/15 px-3.5 py-2 text-sm" disabled={busy} onClick={() => setResched((x) => !x)}>Reschedule</button>
          <button className="px-2 text-sm text-muted underline" disabled={busy} onClick={() => save({ status: "Cancelled" })}>Cancel</button>
          {f.phone && (
            <WhatsAppCompose
              phone={f.phone}
              initial={`Hi${f.who && !/^\+?\d/.test(f.who) ? " " + f.who.split(" ")[0] : ""}, this is AB Glow. `}
              consentNote={f.marketingConsent === "Yes" ? undefined : "No marketing consent recorded: only send messages about their order or enquiry."}
            />
          )}
        </div>
      )}
      {resched && (
        <div className="mt-2 flex flex-wrap gap-2">
          <input type="datetime-local" className={`${inputCls} w-auto`} value={due} onChange={(e) => setDue(e.target.value)} />
          <button className="btn-gold-sm" disabled={busy || !due} onClick={() => save({ dueAt: due }).then(() => setResched(false))}>Save</button>
        </div>
      )}
      {msg && <p className="mt-2 text-sm text-red-300" role="alert">{msg}</p>}
    </Card>
  );
}
