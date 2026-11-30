"use client";

import { useEffect, useState } from "react";
import { isValidIndianPhone } from "@/lib/format";
import { AREAS, getInterestedArea, getLatestUtm, getUtm, setInterestedArea } from "@/lib/storage";
import { track } from "@/lib/analytics";

/** Enquiry form shown while the pickup point is not yet operational. */
export function PickupInterestForm() {
  const [f, setF] = useState({ name: "", phone: "", area: "", message: "", consent: false });
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");
  useEffect(() => setF((x) => ({ ...x, area: x.area || getInterestedArea() })), []);
  return state === "done" ? (
    <div className="rounded-xl border border-gold/40 p-5" role="status">
      <p className="font-serif text-2xl">Thank you.</p>
      <p className="mt-2 text-cream/80">We&apos;ll reply on WhatsApp. Nothing is booked yet. We&apos;ll let you know how you can get AB Glow in your area.</p>
    </div>
  ) : (
    <form
      noValidate
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (f.name.trim().length < 2) return setErr("Please enter your name.");
        if (!isValidIndianPhone(f.phone)) return setErr("Please enter a valid 10-digit WhatsApp number.");
        if (!f.consent) return setErr("Please tick the box so we can reply on WhatsApp.");
        setErr("");
        setState("sending");
        if (f.area) setInterestedArea(f.area);
        try {
          const r = await fetch("/api/lead", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind: "pickup-interest", name: f.name, phone: f.phone, area: f.area, message: f.message, consent: true, utm: getUtm(), latestUtm: getLatestUtm(), page: location.pathname }),
          });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) throw new Error(j.error || "Could not send. Please try again.");
          track.lead("pickup_interest");
          setState("done");
        } catch (x) {
          setState("idle");
          setErr(x instanceof Error ? x.message : "Could not send. Please try again.");
        }
      }}
    >
      <input className="field" placeholder="Your name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="flex rounded-lg border border-white/15 bg-ink focus-within:border-gold">
        <span className="grid place-items-center pl-4 text-muted">+91</span>
        <input className="w-full bg-transparent px-3 py-3.5 text-cream outline-none" inputMode="numeric" maxLength={10} placeholder="WhatsApp number" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} />
      </div>
      <select className="field" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} aria-label="Your area">
        <option value="">Your area</option>
        {AREAS.map((a) => <option key={a}>{a}</option>)}
        <option>Other</option>
      </select>
      <textarea className="field" rows={2} maxLength={400} placeholder="What would you like? (optional)" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      <label className="flex items-start gap-3 text-sm text-cream/80">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-gold" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />
        Reply to me on WhatsApp about this enquiry and AB Glow offers. I can opt out anytime.
      </label>
      {err && <p className="text-sm text-red-300" role="alert">{err}</p>}
      <button className="btn-gold w-full" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send enquiry"}</button>
    </form>
  );
}
