"use client";

import { useEffect } from "react";
import { captureUtm } from "@/lib/storage";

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
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
