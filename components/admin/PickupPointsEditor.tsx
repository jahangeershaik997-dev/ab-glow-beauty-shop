"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pickupReadiness, type PickupPoint } from "@/data/pickup-points";
import { parseCoords } from "@/lib/delivery";
import { useAdminApi } from "./AdminContext";
import { Badge, Card, inputCls, labelCls } from "./ui";

type Row = Omit<PickupPoint, "lat" | "lng" | "pickupFee" | "coldPackPickupFee"> & { lat: string; lng: string; pickupFee: string; coldPackPickupFee: string; pin: string };
const toRow = (p: PickupPoint): Row => ({ ...p, lat: p.lat === null ? "" : String(p.lat), lng: p.lng === null ? "" : String(p.lng), pickupFee: p.pickupFee === null ? "" : String(p.pickupFee), coldPackPickupFee: p.coldPackPickupFee === null ? "" : String(p.coldPackPickupFee), pin: "" });
const fromRow = (r: Row): PickupPoint => ({ ...r, lat: r.lat === "" ? null : Number(r.lat), lng: r.lng === "" ? null : Number(r.lng), pickupFee: r.pickupFee === "" ? null : Number(r.pickupFee), coldPackPickupFee: r.coldPackPickupFee === "" ? null : Number(r.coldPackPickupFee) });

export function PickupPointsEditor({ initial, rev: r0, canSave }: { initial: PickupPoint[]; rev: number; canSave: boolean }) {
  const api = useAdminApi();
  const router = useRouter();
  const [rows, setRows] = useState(initial.map(toRow));
  const [rev, setRev] = useState(r0);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const set = (i: number, p: Partial<Row>) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
    setDirty(true);
  };

  return (
    <div className="space-y-3">
      {rows.map((p, i) => {
        const missing = pickupReadiness(fromRow(p));
        return (
          <Card key={p.id} className={p.status === "ready" ? "border-emerald-400/40" : "border-gold/40"}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-serif text-xl">{p.publicName || p.name}</p>
              <Badge tone={p.status === "ready" ? "green" : p.status === "paused" ? "red" : "gold"}>
                {p.status === "ready" ? "Ready (public)" : p.status === "paused" ? "Paused" : "Proposed (not public)"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted">
              Public page: /pickup/{p.slug}. Until Ready, it shows an enquiry form only, with no address, and is hidden from Google. A pickup point never dispatches deliveries.
            </p>
            {missing.length > 0 && (
              <p className="mt-2 text-sm text-gold">Before it can go Ready: {missing.join(" · ")}</p>
            )}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label><span className={labelCls}>Public name</span><input className={inputCls} value={p.publicName} placeholder="e.g. AB Glow Pickup – West Hyderabad" onChange={(e) => set(i, { publicName: e.target.value })} /></label>
              <label><span className={labelCls}>Area shown to customers</span><input className={inputCls} value={p.area} placeholder="Only once confirmed" onChange={(e) => set(i, { area: e.target.value })} /></label>
              <label><span className={labelCls}>Pincode (for order numbers)</span><input className={inputCls} inputMode="numeric" maxLength={6} value={p.pincode} onChange={(e) => set(i, { pincode: e.target.value.replace(/\D/g, "") })} /></label>
              <label><span className={labelCls}>Contact number</span><input className={inputCls} inputMode="tel" value={p.phone} onChange={(e) => set(i, { phone: e.target.value })} /></label>
              <label><span className={labelCls}>Pickup hours</span><input className={inputCls} value={p.hours} placeholder="e.g. Mon–Sat 11 am – 8 pm" onChange={(e) => set(i, { hours: e.target.value })} /></label>
              <label>
                <span className={labelCls}>Customers can</span>
                <select className={inputCls} value={p.access} onChange={(e) => set(i, { access: e.target.value as Row["access"] })}>
                  <option value="">Not decided</option>
                  <option value="confirmed-orders-only">Collect confirmed orders only</option>
                  <option value="walk-in">Walk in and buy</option>
                </select>
              </label>
              <label className="sm:col-span-2"><span className={labelCls}>Pickup instructions</span><input className={inputCls} value={p.instructions} placeholder="e.g. Ring the bell at the gate and show your order number" onChange={(e) => set(i, { instructions: e.target.value })} /></label>
              <label>
                <span className={labelCls}>Suitable refrigerated storage on site?</span>
                <select className={inputCls} value={p.refrigerated} onChange={(e) => set(i, { refrigerated: e.target.value as Row["refrigerated"] })}>
                  <option value="">Not checked</option>
                  <option value="yes">Yes, checked</option>
                  <option value="no">No</option>
                </select>
              </label>
              <label><span className={labelCls}>Pickup charge (₹, 0 allowed)</span><input className={inputCls} inputMode="numeric" value={p.pickupFee} placeholder="Not decided" onChange={(e) => set(i, { pickupFee: e.target.value.replace(/\D/g, "") })} /></label>
              <label>
                <span className={labelCls}>Cold-pack fee on pickup orders?</span>
                <select className={inputCls} value={p.coldPackOnPickup} onChange={(e) => set(i, { coldPackOnPickup: e.target.value as Row["coldPackOnPickup"] })}>
                  <option value="">Not decided</option>
                  <option value="yes">Yes, charge cold pack</option>
                  <option value="no">No cold-pack fee</option>
                </select>
              </label>
              {p.coldPackOnPickup === "yes" && (
                <label><span className={labelCls}>Cold-pack fee for pickup (₹)</span><input className={inputCls} inputMode="numeric" value={p.coldPackPickupFee} placeholder="Required" onChange={(e) => set(i, { coldPackPickupFee: e.target.value.replace(/\D/g, "") })} /></label>
              )}
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-gold" checked={p.operationalConfirmed} onChange={(e) => set(i, { operationalConfirmed: e.target.checked })} />
                Stock is physically in place (creams in the fridge) and someone can confirm and hand over orders. Planned stock is not enough.
              </label>
              <label className="sm:col-span-2"><span className={labelCls}>Exact address (private until approved)</span><input className={inputCls} value={p.address} onChange={(e) => set(i, { address: e.target.value })} /></label>
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-gold" checked={p.addressApproved} onChange={(e) => set(i, { addressApproved: e.target.checked })} />
                I approve showing this exact address publicly (website, WhatsApp messages and banner). Leave unticked to share it only after an order is confirmed.
              </label>
              <label className="sm:col-span-2"><span className={labelCls}>Google Maps link</span><input className={inputCls} value={p.mapsUrl} onChange={(e) => set(i, { mapsUrl: e.target.value.trim() })} /></label>
              <div className="flex gap-2 sm:col-span-2">
                <input className={inputCls} placeholder="Paste lat, lng or a full Google Maps URL" value={p.pin} onChange={(e) => set(i, { pin: e.target.value })} />
                <button type="button" className="shrink-0 rounded-lg border border-white/15 px-3 text-sm" onClick={() => { const c = parseCoords(p.pin); if (c) set(i, { lat: String(c.lat), lng: String(c.lng), coordsVerified: false, pin: "" }); else setMsg({ ok: false, t: "No coordinates found in that text." }); }}>Fill</button>
              </div>
              <label><span className={labelCls}>Latitude</span><input className={inputCls} value={p.lat} onChange={(e) => set(i, { lat: e.target.value, coordsVerified: false })} /></label>
              <label><span className={labelCls}>Longitude</span><input className={inputCls} value={p.lng} onChange={(e) => set(i, { lng: e.target.value, coordsVerified: false })} /></label>
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-gold" disabled={p.lat === "" || p.lng === ""} checked={p.coordsVerified} onChange={(e) => set(i, { coordsVerified: e.target.checked })} />
                I checked these coordinates on the map against the real entrance. (Directions show only with an approved address and verified pin.)
              </label>
              <label>
                <span className={labelCls}>Status</span>
                <select className={inputCls} value={p.status} onChange={(e) => set(i, { status: e.target.value as Row["status"] })}>
                  <option value="proposed">Proposed (not public)</option>
                  <option value="ready" disabled={missing.length > 0}>Ready (public){missing.length ? " – details missing" : ""}</option>
                  <option value="paused">Paused (not public)</option>
                </select>
              </label>
            </div>
          </Card>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="btn-gold-sm"
          disabled={!canSave || busy || !dirty}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            const r = await api<{ rev: number }>("/api/admin/pickup-points", "PUT", { items: rows.map(({ pin: _p, ...x }) => x), expectedRev: rev });
            setBusy(false);
            if (r.ok) {
              setRev(r.data.rev);
              setDirty(false);
              setMsg({ ok: true, t: "Pickup point saved." });
              router.refresh();
            } else setMsg({ ok: false, t: r.error });
          }}
        >
          {busy ? "Saving…" : "Save pickup point"}
        </button>
        {dirty && !busy && <span className="text-xs text-gold">Unsaved changes</span>}
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.t}</span>}
      </div>
    </div>
  );
}
