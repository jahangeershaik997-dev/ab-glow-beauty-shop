import type { Metadata } from "next";
import { site } from "@/config/site";
import { Legal } from "@/components/Legal";

export const metadata: Metadata = { title: "Refund Policy", alternates: { canonical: "/refund" } };

export default function Page() {
  return (
    <Legal title="Refund & Cancellation Policy" updated="30 November 2026">
      <p>Because our creams are fresh, temperature-sensitive products, we cannot accept returns of opened products for hygiene reasons.</p>
      <h2>Damaged, wrong or missing items</h2>
      <p>If your order arrives damaged, leaking, warm or incorrect, send us a photo on WhatsApp (+91 {site.supportPhone}) within 24 hours of delivery. We will replace the product or give a full refund.</p>
      <h2>Cancellations</h2>
      <p>You can cancel free of charge before your order leaves the store. Once it is out for delivery, it cannot be cancelled.</p>
      <h2>Refund timeline</h2>
      <p>Approved refunds for online payments are sent back to the original payment method within 5–7 working days. COD refunds are made by UPI or bank transfer.</p>
      <h2>Contact</h2>
      <p>WhatsApp or call +91 {site.supportPhone}, or email {site.supportEmail}.</p>
    </Legal>
  );
}
