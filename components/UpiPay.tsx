"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { site } from "@/config/site";
import { inr } from "@/lib/format";
import { PayIcon } from "./PayLogos";

const upiQuery = (amount: number, orderId: string) =>
  new URLSearchParams({ pa: site.upi.id, pn: site.upi.name, am: amount.toFixed(2), cu: "INR", tn: `Order ${orderId}` })
    .toString()
    .replace(/\+/g, "%20");

/** Standard upi:// link with the exact amount and order number (any UPI app; used in the QR). */
export function upiLink(amount: number, orderId: string) {
  return `upi://pay?${upiQuery(amount, orderId)}`;
}

/** App-specific links so a customer paying on the same phone can open their app directly. */
export function upiAppLinks(amount: number, orderId: string) {
  const q = upiQuery(amount, orderId);
  return [
    { app: "PhonePe", href: `phonepe://pay?${q}` },
    { app: "Google Pay", href: `tez://upi/pay?${q}` },
    { app: "Paytm", href: `paytmmp://pay?${q}` },
    { app: "Other UPI", href: `upi://pay?${q}` },
  ];
}

/**
 * Free UPI payment for one order: a QR made on this page for this order's amount, plus a
 * "Pay with UPI app" button for phones. Nothing is verified automatically.
 */
export function UpiPay({ amount, orderId }: { amount: number; orderId: string }) {
  const link = upiLink(amount, orderId);
  const [svg, setSvg] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    QRCode.toString(link, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#14237E", light: "#ffffff" } }).then(setSvg).catch(() => setSvg(""));
  }, [link]);
  const wa = `https://wa.me/${site.orderWhatsappNumber}?text=${encodeURIComponent(`Hi, I've paid ${inr(amount)} by UPI for order ${orderId}. Screenshot attached.`)}`;
  return (
    <div className="mt-8 rounded-2xl border border-gold/40 bg-ink2 p-5 text-center">
      <p className="eyebrow">Pay now by UPI (optional)</p>
      <p className="mt-2 font-serif text-3xl text-cream">{inr(amount)}</p>
      <p className="mt-1 text-xs text-muted">Order {orderId} · to {site.upi.name}</p>
      <div className="mt-4 md:hidden">
        <p className="text-sm font-medium text-cream">Pay on this phone</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {upiAppLinks(amount, orderId).map((a) => (
            <a key={a.app} href={a.href} className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-line/15 bg-white px-3 text-sm font-semibold text-[#1f2937] shadow-sm active:scale-[0.98]">
              {a.app === "Other UPI" ? (
                <span className="grid h-6 w-6 place-items-center rounded-md bg-[#097939] text-[9px] font-bold text-white" aria-hidden>UPI</span>
              ) : (
                <PayIcon app={a.app} className={a.app === "PhonePe" ? "h-6 w-6" : "h-9 w-20"} />
              )}
              {/* Google Pay / Paytm logos already show the name */}
              <span className={a.app === "Google Pay" || a.app === "Paytm" ? "sr-only" : ""}>{a.app}</span>
            </a>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Opens the app with the amount and order number filled in. If an app doesn&apos;t open, try another or use the UPI ID below.</p>
        <p className="mt-4 text-sm font-medium text-cream">Or scan from another phone</p>
      </div>
      {svg ? (
        <div className="mx-auto mt-4 w-52 rounded-xl bg-white p-2" aria-label={`UPI QR code for ${inr(amount)}`} dangerouslySetInnerHTML={{ __html: svg }} />
      ) : null}
      <p className="mt-2 text-xs text-muted">Scan with any UPI app. Amount and order number are filled in.</p>
      <button
        type="button"
        className="mt-3 text-sm text-royal underline"
        onClick={() => {
          navigator.clipboard?.writeText(site.upi.id).then(() => setCopied(true)).catch(() => {});
        }}
      >
        {copied ? "UPI ID copied ✓" : `UPI ID: ${site.upi.id} (copy)`}
      </button>
      <div className="mt-4 rounded-xl bg-gold/10 p-3 text-left text-xs text-cream/85">
        <p className="font-medium text-cream">After paying</p>
        <p className="mt-1">Please pay exactly {inr(amount)} and send us the payment screenshot on WhatsApp. We confirm your payment once it reaches our account.</p>
        <a href={wa} target="_blank" rel="noopener" className="mt-2 inline-block font-medium text-royal underline">Send payment screenshot on WhatsApp</a>
      </div>
    </div>
  );
}
