"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { isValidIndianPhone } from "@/lib/format";
import { getLatestUtm, getLS, getUtm, setLS } from "@/lib/storage";
import { track } from "@/lib/analytics";
import { CloseIcon } from "./Icons";

const KEY = "ab_lead_done";

export function LeadPopup({ enabled = true }: { enabled?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");

  const blocked = ["/checkout", "/cart"].includes(path) || path.startsWith("/order") || path.startsWith("/pickup");

  useEffect(() => {
    if (!enabled || !site.leadPopup.enabled || blocked || getLS(KEY, false)) return;
    let fired = false;
    const show = () => {
      if (fired || getLS(KEY, false)) return;
      fired = true;
      setOpen(true);
      cleanup();
    };
    const onScroll = () => {
      const h = document.documentElement;
      if ((h.scrollTop + innerHeight) / h.scrollHeight >= site.leadPopup.scrollPercent) show();
    };
    const t = setTimeout(show, site.leadPopup.delayMs);
    window.addEventListener("scroll", onScroll, { passive: true });
    const cleanup = () => {
      clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
    };
    return cleanup;
  }, [blocked, enabled]);

  const close = () => {
    setLS(KEY, true);
    setOpen(false);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidIndianPhone(phone)) return setErr("Please enter a valid 10-digit WhatsApp number.");
    if (!consent) return setErr("Please tick the box to receive the offer on WhatsApp.");
    setErr("");
    setState("sending");
    try {
      const r = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, consent, utm: getUtm(), latestUtm: getLatestUtm(), page: path }),
      });
      if (!r.ok) throw new Error();
      track.lead();
      setLS(KEY, true);
      setState("done");
    } catch {
      setState("error");
      setErr("Something went wrong. Please try again.");
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="lead-title">
      <div className="fade-up w-full max-w-md rounded-t-2xl border border-gold/30 bg-ink p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4">
          <p className="eyebrow">First-order offer</p>
          <button onClick={close} className="-m-2 p-2 text-muted hover:text-cream" aria-label="Close">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        {state === "done" ? (
          <div className="mt-3">
            <h2 id="lead-title" className="font-serif text-3xl text-cream">You are in.</h2>
            <p className="mt-2 text-sm text-cream/75">
              Use code <strong className="text-gold">{site.coupon.code}</strong> at checkout for ₹{site.coupon.amount} off your first order.
            </p>
            <button onClick={close} className="btn-gold mt-5 w-full">Start shopping</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-3" noValidate>
            <h2 id="lead-title" className="font-serif text-3xl leading-tight text-cream">₹{site.coupon.amount} off your first order</h2>
            <p className="mt-2 text-sm text-cream/75">Enter your WhatsApp number and we will send your code.</p>
            <label className="mt-5 block">
              <span className="sr-only">WhatsApp number</span>
              <div className="flex rounded-lg border border-white/15 bg-ink2 focus-within:border-gold">
                <span className="grid place-items-center pl-4 text-sm text-muted">+91</span>
                <input
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="10-digit WhatsApp number"
                  className="w-full bg-transparent px-3 py-3.5 text-cream outline-none placeholder:text-muted"
                />
              </div>
            </label>
            <label className="mt-4 flex items-start gap-3 text-xs text-cream/75">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-gold" />
              I agree to receive offers and order updates from AB Glow on WhatsApp. I can opt out anytime.
            </label>
            {err && <p className="mt-3 text-sm text-red-300" role="alert">{err}</p>}
            <button className="btn-gold mt-5 w-full" disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : "Get my ₹100 code"}
            </button>
            <button type="button" onClick={close} className="mt-3 w-full py-2 text-xs text-muted hover:text-cream">No thanks</button>
          </form>
        )}
      </div>
    </div>
  );
}
