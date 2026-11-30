"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { GA_ID, PIXEL_ID, consentState, flushQueue, isProductionHost, track } from "@/lib/analytics";

export const analyticsConfigured = !!(GA_ID || PIXEL_ID);

/**
 * Loads GA4 / Meta Pixel only after the visitor accepts analytics, only on the production
 * host, and only when IDs are configured. Lives only in the storefront layout (never admin).
 * Withdrawing consent disables GA, revokes the Pixel and reloads so no scripts stay active.
 */
export function Analytics() {
  const [granted, setGranted] = useState(false);
  useEffect(() => {
    const sync = () => {
      const now = consentState() === "granted" && isProductionHost();
      setGranted((was) => {
        if (was && !now) {
          // Withdrawal: stop GA + Pixel immediately, then reload to unload the scripts.
          if (GA_ID) (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = true;
          try {
            window.fbq?.("consent", "revoke");
          } catch {
            /* ignore */
          }
          setTimeout(() => location.reload(), 50);
        }
        return now;
      });
    };
    sync();
    window.addEventListener("ab-consent", sync);
    return () => window.removeEventListener("ab-consent", sync);
  }, []);
  if (!granted || !analyticsConfigured) return null;
  const ready = () => {
    flushQueue();
    try {
      const pending = sessionStorage.getItem("ab_landing_pending");
      if (pending) {
        const { tags, path } = JSON.parse(pending);
        sessionStorage.removeItem("ab_landing_pending");
        track.campaignLanding(tags, path);
      }
    } catch {
      /* ignore */
    }
  };
  return (
    <>
      {GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive" onReady={ready}>
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{allow_google_signals:false,allow_ad_personalization_signals:false});`}
          </Script>
        </>
      )}
      {PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive" onReady={GA_ID ? flushQueue : ready}>
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
