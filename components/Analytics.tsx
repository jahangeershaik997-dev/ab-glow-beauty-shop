"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";

const GA = process.env.NEXT_PUBLIC_GA_ID || "";
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
export const CONSENT_KEY = "ab_analytics_consent"; // "granted" | "denied"
export const analyticsConfigured = !!(GA || PIXEL);

export function readConsent(): "granted" | "denied" | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Loads GA4 / Meta Pixel only when (a) the IDs are configured and (b) the visitor accepted
 * analytics. Lives only in the storefront layout, so admin pages never load it.
 */
export function Analytics() {
  const [granted, setGranted] = useState(false);
  useEffect(() => {
    const sync = () => setGranted(readConsent() === "granted");
    sync();
    window.addEventListener("ab-consent", sync);
    return () => window.removeEventListener("ab-consent", sync);
  }, []);
  if (!granted || !analyticsConfigured) return null;
  const afterLoad = () => {
    try {
      const pending = sessionStorage.getItem("ab_landing_pending");
      if (pending) {
        const { tags, path } = JSON.parse(pending);
        track.campaignLanding(tags, path);
        sessionStorage.removeItem("ab_landing_pending");
      }
    } catch {
      /* ignore */
    }
  };
  return (
    <>
      {GA && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive" onReady={afterLoad}>
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA}',{allow_google_signals:false,allow_ad_personalization_signals:false});`}
          </Script>
        </>
      )}
      {PIXEL && (
        <Script id="meta-pixel" strategy="afterInteractive" onReady={GA ? undefined : afterLoad}>
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
