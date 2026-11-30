"use client";

import { useEffect } from "react";
import { captureUtm } from "@/lib/storage";

/** Captures UTM on first visit and registers the service worker. */
export function ClientBoot() {
  useEffect(() => {
    captureUtm();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
