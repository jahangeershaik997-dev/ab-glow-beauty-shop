"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "../AdminContext";
import { Card, inputCls, labelCls } from "../ui";

export function AddCustomer({ branches }: { branches: { id: string; name: string }[] }) {
  const api = useAdminApi();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", area: "", address: "", pincode: "", preferredBranchId: "", marketingConsent: false, orderUpdatesConsent: false });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open) return <button className="btn-outline min-h-[40px] px-4 text-sm" onClick={() => setOpen(true)}>Add customer</button>;
  return (
    <Card className="mb-2">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMsg("");
          const r = await api<{ phone: string }>("/api/admin/customers", "POST", { ...f, source: "Added by staff" });
          setBusy(false);
          if (r.ok) router.push(`/admin/customers/${r.data.phone}`);
          else if (r.status === 409 && r.data.existingPhone) {
            setMsg("This phone number already belongs to a customer. Opening their record…");
            router.push(`/admin/customers/${r.data.existingPhone}`);
          } else setMsg(r.error);
        }}
      >
        <label><span className={labelCls}>Name *</span><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
        <label><span className={labelCls}>Mobile number *</span><input className={inputCls} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98765 43210" required /></label>
        <label><span className={labelCls}>Area</span><input className={inputCls} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} /></label>
        <label><span className={labelCls}>Pincode</span><input className={inputCls} inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value })} /></label>
        <label className="sm:col-span-2"><span className={labelCls}>Address</span><input className={inputCls} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
        <label>
          <span className={labelCls}>Preferred branch</span>
          <select className={inputCls} value={f.preferredBranchId} onChange={(e) => setF({ ...f, preferredBranchId: e.target.value })}>
            <option value="">Not set</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <div className="space-y-2 pt-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-gold" checked={f.orderUpdatesConsent} onChange={(e) => setF({ ...f, orderUpdatesConsent: e.target.checked })} /> Agreed to order updates on WhatsApp</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-gold" checked={f.marketingConsent} onChange={(e) => setF({ ...f, marketingConsent: e.target.checked })} /> Agreed to offers / marketing</label>
          <p className="text-xs text-muted">Tick only if the customer actually said yes.</p>
        </div>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button className="btn-gold-sm" disabled={busy}>{busy ? "Saving…" : "Save customer"}</button>
          <button type="button" className="text-sm text-muted underline" onClick={() => setOpen(false)}>Cancel</button>
          {msg && <span className="text-sm text-red-300" role="alert">{msg}</span>}
        </div>
      </form>
    </Card>
  );
}
