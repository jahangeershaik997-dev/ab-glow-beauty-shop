"use client";

import { useState } from "react";
import type { Assignment, LocationComparison } from "@/lib/delivery";
import { useAdminApi } from "./AdminContext";
import { Card, inputCls, labelCls } from "./ui";

type Res = { byPincode: Assignment | null; byLocation: Assignment | null; locationOnly: LocationComparison | null; source: string; storeError: string | null };

function Show({ title, a }: { title: string; a: Assignment }) {
  return (
    <div className="rounded-lg border border-white/10 p-3 text-sm">
      <p className="text-xs uppercase tracking-wider text-muted">{title}</p>
      {a.status === "ok" ? (
        <>
          <p className="mt-1 text-emerald-300">{a.label}: {a.branch.name}</p>
          <p className="text-cream/75">{a.reason}</p>
        </>
      ) : (
        <>
          <p className="mt-1 text-gold">{a.message}</p>
          {"reason" in a && <p className="text-cream/75">{a.reason}</p>}
        </>
      )}
    </div>
  );
}

export function DeliveryCheckTool() {
  const api = useAdminApi();
  const [pin, setPin] = useState("");
  const [loc, setLoc] = useState("");
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  return (
    <Card>
      <form
        className="grid gap-3 sm:grid-cols-[160px_1fr_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr("");
          const r = await api<Res>("/api/admin/delivery-check", "POST", { pincode: pin, location: loc });
          if (r.ok) setRes(r.data);
          else {
            setRes(null);
            setErr(r.error);
          }
        }}
      >
        <label><span className={labelCls}>Pincode</span><input className={inputCls} inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="500085" /></label>
        <label><span className={labelCls}>Location (optional): lat, lng or Google Maps URL</span><input className={inputCls} value={loc} onChange={(e) => setLoc(e.target.value)} /></label>
        <button className="btn-gold-sm self-end" disabled={!pin && !loc}>Check</button>
      </form>
      {err && <p className="mt-3 text-sm text-red-300">{err}</p>}
      {res && (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {res.byPincode && <Show title="By pincode" a={res.byPincode} />}
          {res.byLocation && <Show title="By location + pincode" a={res.byLocation} />}
          {res.locationOnly && (
            <div className="rounded-lg border border-white/10 p-3 text-sm">
              <p className="text-xs uppercase tracking-wider text-muted">Location only (all cities)</p>
              {res.locationOnly.ok ? (
                <p className="mt-1">Nearest: {res.locationOnly.branch.name}, ~{res.locationOnly.distanceKm} km straight line</p>
              ) : (
                <p className="mt-1 text-gold">{res.locationOnly.reason}</p>
              )}
            </div>
          )}
          <p className="text-xs text-muted md:col-span-3">Data source: {res.source === "sheet" ? "Google Sheet" : "built-in defaults"}{res.storeError ? ` (Sheet error: ${res.storeError})` : ""}</p>
        </div>
      )}
    </Card>
  );
}
