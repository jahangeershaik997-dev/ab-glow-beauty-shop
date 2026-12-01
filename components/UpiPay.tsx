"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { site } from "@/config/site";
import { inr } from "@/lib/format";

/** upi:// link with the exact amount and order number (works with GPay, PhonePe, Paytm, BHIM…). */
export function upiLink(amount: number, orderId: string) {
  const q = new URLSearchParams({ pa: site.upi.id, pn: site.upi.name, am: amount.toFixed(2), cu: "INR", tn: `Order ${orderId}` });
  return `upi://pay?${q.toString().replace(/\+/g, "%20")}`;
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
  const wa = `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(`Hi, I've paid ${inr(amount)} by UPI for order ${orderId}. Screenshot attached.`)}`;
  return (
    <div className="mt-8 rounded-2xl border border-gold/40 bg-ink2 p-5 text-center">
      <p className="eyebrow">Pay now by UPI (optional)</p>
      <p className="mt-2 font-serif text-3xl text-cream">{inr(amount)}</p>
      <p className="mt-1 text-xs text-muted">Order {orderId} · to {site.upi.name}</p>
      <a href={link} className="btn-gold mt-4 w-full md:hidden">Pay with UPI app (GPay / PhonePe / Paytm)</a>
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
