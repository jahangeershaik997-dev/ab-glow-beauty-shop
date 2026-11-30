"use client";

import { useEffect } from "react";
import { captureUtm } from "@/lib/storage";
import { track } from "@/lib/analytics";

/** Captures UTM on first visit and registers the service worker. */
export function ClientBoot() {
  useEffect(() => {
    const tags = captureUtm();
    // Remember a campaign landing so it can be reported once analytics is allowed.
    if (tags) {
      try {
        sessionStorage.setItem("ab_landing_pending", JSON.stringify({ tags, path: location.pathname }));
      } catch {
        /* ignore */
      }
    }
    // Count taps on any WhatsApp link (label only, never the phone number or message).
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href*='wa.me/']") as HTMLAnchorElement | null;
      if (a) track.whatsappClick(a.dataset.wa || "general", location.pathname);
    };
    document.addEventListener("click", onClick, true);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
