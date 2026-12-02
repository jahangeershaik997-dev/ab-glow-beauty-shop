"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DeliverySettings } from "@/lib/types";
import { formatCoupons } from "@/lib/coupons";
import { useAdminApi } from "./AdminContext";
import { Card, inputCls, labelCls } from "./ui";

export function SettingsEditor({ initial, rev: r0, canSave }: { initial: DeliverySettings; rev: number; canSave: boolean }) {
  const api = useAdminApi();
  const router = useRouter();
  const [s, setS] = useState({ ...initial, extra: initial.extraHyderabadPincodes.join(", "), niz: initial.nizamabadPincodes.join(", "), cp: formatCoupons(initial.coupons || []) });
  const [rev, setRev] = useState(r0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const num = (k: keyof DeliverySettings, label: string, hint?: string) => (
    <label>
      <span className={labelCls}>{label}</span>
      <input className={inputCls} inputMode="numeric" value={String(s[k])} onChange={(e) => setS({ ...s, [k]: e.target.value.replace(/\D/g, "") })} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
  return (
    <Card>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {num("deliveryFee", "Delivery fee (₹)")}
        {num("coldPackFee", "Cold-pack fee (₹)")}
        {num("cutoffHour", "Cut-off hour (0–23, IST)", "Orders from this hour are delivered next morning")}
        {num("maxDistanceKm", "Delivery radius (km)", "Straight-line, for location-based assignment")}
        {num("etaMinHours", "Delivery time from (hours)")}
        {num("etaMaxHours", "Delivery time to (hours)")}
        {num("codFee", "COD fee (₹)")}
        <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" className="h-4 w-4 accent-gold" checked={s.codEnabled} onChange={(e) => setS({ ...s, codEnabled: e.target.checked })} /> Offer cash on delivery</label>
        {num("hyderabadPinFrom", "Hyderabad zone: from pincode")}
        {num("hyderabadPinTo", "Hyderabad zone: to pincode")}
        <label className="col-span-2"><span className={labelCls}>Extra Hyderabad zone pincodes</span><input className={inputCls} value={s.extra} onChange={(e) => setS({ ...s, extra: e.target.value })} placeholder="e.g. 501218, 502032" /></label>
        <label className="col-span-2 md:col-span-4"><span className={labelCls}>Nizamabad zone pincodes (served only by Nizamabad branches)</span><input className={inputCls} value={s.niz} onChange={(e) => setS({ ...s, niz: e.target.value })} /></label>
        <label className="col-span-2 md:col-span-4">
          <span className={labelCls}>Coupon codes (one per line: CODE amount minimum-order)</span>
          <textarea className={inputCls} rows={3} value={s.cp} onChange={(e) => setS({ ...s, cp: e.target.value })} placeholder={"ABWEB100 100 500\nGLOW10 10% 0"} />
          <span className="mt-1 block text-xs text-muted">ABWEB100 100 500 = ₹100 off on ₹500+. GLOW10 10% 0 = 10% off, no minimum. Each number can use a coupon once. Delete a line to stop a coupon.</span>
        </label>
      </div>
      <p className="mt-3 text-xs text-muted">Zones decide which pincodes we talk about at all. A pincode still needs a coverage entry (or verified store locations) before a branch is assigned.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          className="btn-gold-sm"
          disabled={!canSave || busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            const { extra, niz, cp, ...rest } = s;
            const values = { ...rest, extraHyderabadPincodes: extra.split(/[,\s]+/).filter(Boolean), nizamabadPincodes: niz.split(/[,\s]+/).filter(Boolean), coupons: cp };
            const res = await api<{ rev: number }>("/api/admin/settings", "PUT", { values, expectedRev: rev });
            setBusy(false);
            if (res.ok) {
              setRev(res.data.rev);
              setMsg({ ok: true, text: "Settings saved. The shop updates within a minute." });
              router.refresh();
            } else setMsg({ ok: false, text: res.error });
          }}
        >
          {busy ? "Saving…" : "Save settings"}
        </button>
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>}
      </div>
    </Card>
  );
}
