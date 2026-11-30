"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONSENT_KEY, consentState, isProductionHost } from "@/lib/analytics";
import { analyticsConfigured } from "./Analytics";

/**
 * Analytics consent (separate from WhatsApp order-update and marketing consent).
 * Asked once on the production site when analytics IDs are configured. Can be reopened from
 * the footer ("Analytics settings") to change or withdraw the choice at any time.
 */
export function ConsentBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (analyticsConfigured && isProductionHost() && consentState() === null) setShow(true);
    const open = () => setShow(true);
    window.addEventListener("ab-consent-open", open);
    return () => window.removeEventListener("ab-consent-open", open);
  }, []);
  if (!show) return null;
  const choose = (v: "granted" | "denied") => {
    try {
      localStorage.setItem(CONSENT_KEY, v);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event("ab-consent"));
    setShow(false);
  };
  const current = consentState();
  return (
    <div role="dialog" aria-label="Analytics consent" className="fixed inset-x-3 bottom-24 z-50 rounded-xl border border-gold/30 bg-ink2 p-4 text-sm shadow-2xl md:bottom-6 md:left-auto md:right-6 md:max-w-sm">
      <p className="text-cream/90">
        May we use analytics cookies to count visits and see which pages and campaigns work? We never send your name, phone or
        address. This is separate from WhatsApp messages. <Link href="/privacy" className="underline">Privacy</Link>
      </p>
      {current && <p className="mt-2 text-xs text-muted">Current choice: {current === "granted" ? "allowed" : "not allowed"}.</p>}
      <div className="mt-3 flex gap-2">
        <button className="btn-gold-sm" onClick={() => choose("granted")}>Accept</button>
        <button className="rounded-full border border-white/15 px-4 text-cream/80" onClick={() => choose("denied")}>{current === "granted" ? "Withdraw" : "No thanks"}</button>
      </div>
    </div>
  );
}

/** Footer link to reopen the consent choice. */
export function AnalyticsSettingsLink() {
  if (!analyticsConfigured) return null;
  return (
    <button type="button" className="hover:text-gold" onClick={() => window.dispatchEvent(new Event("ab-consent-open"))}>
      Analytics settings
    </button>
  );
}
