"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { branchIssues, type Branch } from "@/data/branches";
import { inCity, parseCoords } from "@/lib/delivery";
import { useAdminApi } from "./AdminContext";
import { Badge, Card, inputCls, labelCls } from "./ui";

type Row = Omit<Branch, "phones" | "lat" | "lng"> & { phones: string; lat: string; lng: string; pin: string };
const toRow = (b: Branch): Row => ({ ...b, phones: b.phones.join(", "), lat: b.lat === null ? "" : String(b.lat), lng: b.lng === null ? "" : String(b.lng), pin: "" });

export function BranchesEditor({ initial, rev: r0, canSave }: { initial: Branch[]; rev: number; canSave: boolean }) {
  const api = useAdminApi();
  const router = useRouter();
  const [rows, setRows] = useState(initial.map(toRow));
  const [rev, setRev] = useState(r0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (i: number, p: Partial<Row>) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
    setDirty(true);
  };

  return (
    <div className="space-y-3">
      {rows.map((b, i) => {
        const asBranch: Branch = { ...b, phones: b.phones.split(/[,\s]+/).filter(Boolean), lat: b.lat === "" ? null : Number(b.lat), lng: b.lng === "" ? null : Number(b.lng) };
        const issues = branchIssues(asBranch);
        const coordsOk = asBranch.lat !== null && asBranch.lng !== null;
        const outside = coordsOk && !inCity({ lat: asBranch.lat!, lng: asBranch.lng! }, b.city);
        return (
          <Card key={b.id} className={issues.length && b.active ? "border-gold/40" : ""}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-serif text-xl">{b.name} <span className="text-sm text-muted">({b.city})</span></p>
              <div className="flex flex-wrap gap-1">
                {!b.active && <Badge>Inactive</Badge>}
                {issues.length ? issues.map((x) => <Badge key={x} tone="gold">{x}</Badge>) : <Badge tone="green">Location verified</Badge>}
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label><span className={labelCls}>Name</span><input className={inputCls} value={b.name} onChange={(e) => set(i, { name: e.target.value })} /></label>
              <label><span className={labelCls}>Phones (comma separated)</span><input className={inputCls} value={b.phones} onChange={(e) => set(i, { phones: e.target.value })} /></label>
              <label className="sm:col-span-2"><span className={labelCls}>Address</span><input className={inputCls} value={b.address} onChange={(e) => set(i, { address: e.target.value })} /></label>
              <label className="sm:col-span-2"><span className={labelCls}>Google Maps link</span><input className={inputCls} value={b.mapsUrl} placeholder="https://maps.app.goo.gl/…" onChange={(e) => set(i, { mapsUrl: e.target.value.trim() })} /></label>
              <label className="sm:col-span-2">
                <span className={labelCls}>Paste coordinates or a full Google Maps URL to fill lat/lng</span>
                <div className="flex gap-2">
                  <input className={inputCls} value={b.pin} placeholder="17.3245, 78.4721  or  https://www.google.com/maps/place/…@17.32,78.47,17z" onChange={(e) => set(i, { pin: e.target.value })} />
                  <button
                    type="button"
                    className="shrink-0 rounded-lg border border-white/15 px-3 text-sm"
                    onClick={() => {
                      const c = parseCoords(b.pin);
                      if (c) set(i, { lat: String(c.lat), lng: String(c.lng), coordsVerified: false, pin: "" });
                      else setMsg({ ok: false, text: `${b.name}: no coordinates found. Short maps.app.goo.gl links don't contain them; open the link, then copy the long URL or right-click the pin and copy the numbers.` });
                    }}
                  >
                    Fill
                  </button>
                </div>
              </label>
              <label><span className={labelCls}>Latitude</span><input className={inputCls} inputMode="decimal" value={b.lat} onChange={(e) => set(i, { lat: e.target.value.trim(), coordsVerified: false })} /></label>
              <label><span className={labelCls}>Longitude</span><input className={inputCls} inputMode="decimal" value={b.lng} onChange={(e) => set(i, { lng: e.target.value.trim(), coordsVerified: false })} /></label>
              {outside && <p className="text-sm text-red-300 sm:col-span-2">These coordinates are outside {b.city}. Check the pin.</p>}
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-gold" disabled={!coordsOk || outside} checked={b.coordsVerified} onChange={(e) => set(i, { coordsVerified: e.target.checked })} />
                <span>I checked these coordinates against the real store location. Only verified branches are used for &ldquo;Use my location&rdquo;.</span>
              </label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-gold" checked={b.active} onChange={(e) => set(i, { active: e.target.checked })} /> Active (shown and assignable)</label>
              {coordsOk && (
                <a className="text-sm text-gold underline" target="_blank" rel="noopener" href={`https://www.google.com/maps?q=${b.lat},${b.lng}`}>Open these coordinates in Google Maps</a>
              )}
            </div>
          </Card>
        );
      })}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-white/10 bg-ink/95 px-4 py-3 backdrop-blur">
        <button
          className="btn-gold-sm"
          disabled={!canSave || busy || !dirty}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            const items = rows.map(({ pin: _pin, ...r }) => ({ ...r, lat: r.lat === "" ? null : Number(r.lat), lng: r.lng === "" ? null : Number(r.lng) }));
            const res = await api<{ rev: number }>("/api/admin/branches", "PUT", { items, expectedRev: rev });
            setBusy(false);
            if (res.ok) {
              setRev(res.data.rev);
              setDirty(false);
              setMsg({ ok: true, text: "Branches saved to Google Sheet." });
              router.refresh();
            } else setMsg({ ok: false, text: res.error });
          }}
        >
          {busy ? "Saving…" : "Save branches"}
        </button>
        {!canSave && <span className="text-xs text-muted">Connect storage to save.</span>}
        {dirty && !busy && <span className="text-xs text-gold">Unsaved changes</span>}
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}
