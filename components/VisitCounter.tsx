"use client";

import { Analytics as VercelAnalytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Cookie-free visit counter (Vercel Web Analytics). Counts page views on the storefront only
 * (admin pages don't include it). No cookies and no personal data: only the page path, referrer,
 * country and device type. Query strings are dropped except campaign tags (utm_*), and order
 * pages are reported without the order number.
 */
function clean(e: BeforeSendEvent): BeforeSendEvent | null {
  try {
    const u = new URL(e.url);
    if (u.pathname.startsWith("/admin")) return null;
    if (u.pathname.startsWith("/order/")) u.pathname = "/order/[id]";
    const keep = new URLSearchParams();
    u.searchParams.forEach((v, k) => {
      if (k.startsWith("utm_")) keep.set(k, v);
    });
    u.search = keep.toString();
    return { ...e, url: u.toString() };
  } catch {
    return e;
  }
}

export function VisitCounter() {
  return <VercelAnalytics beforeSend={clean} />;
}
