"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONSENT_KEY, analyticsConfigured, readConsent } from "./Analytics";

/** Asks once before any analytics loads. Shown only when analytics IDs are configured. */
export function ConsentBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (analyticsConfigured && readConsent() === null) setShow(true);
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
  return (
    <div role="dialog" aria-label="Analytics consent" className="fixed inset-x-3 bottom-24 z-40 rounded-xl border border-gold/30 bg-ink2 p-4 text-sm shadow-2xl md:bottom-6 md:left-auto md:right-6 md:max-w-sm">
      <p className="text-cream/90">
        May we use analytics cookies to see which pages and campaigns work? We never send your name, phone or address.{" "}
        <Link href="/privacy" className="underline">Privacy</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button className="btn-gold-sm" onClick={() => choose("granted")}>Accept</button>
        <button className="rounded-full border border-white/15 px-4 text-cream/80" onClick={() => choose("denied")}>No thanks</button>
      </div>
    </div>
  );
}
