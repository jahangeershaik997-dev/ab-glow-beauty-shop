import type { Metadata } from "next";
import { site } from "@/config/site";
import { Legal } from "@/components/Legal";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function Page() {
  return (
    <Legal title="Privacy Policy" updated="30 November 2026">
      <p>This policy explains how {site.trademark} (&ldquo;we&rdquo;) collects and uses your personal data when you use {site.url.replace("https://", "")}. We follow the Digital Personal Data Protection Act, 2023 (DPDP Act).</p>
      <h2>What we collect</h2>
      <ul>
        <li>Order details: name, mobile number, delivery address, pincode, landmark and the products you buy.</li>
        <li>Your WhatsApp number if you sign up for our first-order offer.</li>
        <li>Your approximate location, only if you tap &ldquo;Use my location&rdquo;. It is used once in your browser to find your nearest store and is not stored.</li>
        <li>Your delivery location, only if you tap &ldquo;Share my current location&rdquo; at checkout. A map link to that spot is saved with your order as your delivery address and used only to deliver it.</li>
        <li>Basic usage data (pages visited, how you found us) through Google Analytics and Meta Pixel, if enabled.</li>
        <li>Anonymous visit counts (page, referring site, country and device type) through Vercel Web Analytics. This uses no cookies and does not identify you.</li>
      </ul>
      <h2>Why we use it</h2>
      <ul>
        <li>To deliver your order and contact you about it.</li>
        <li>To send offers and updates on WhatsApp, only if you give consent.</li>
        <li>To improve our website and advertising.</li>
      </ul>
      <h2>Consent and your rights</h2>
      <p>You give consent by ticking the checkbox on our forms. You can withdraw consent at any time by replying STOP on WhatsApp or contacting us. You may ask us to access, correct or delete your data, and to name a nominee, as provided under the DPDP Act.</p>
      <h2>Sharing</h2>
      <p>We share data only with service providers who help us run the shop: Razorpay (payments), Google (order records and analytics), Vercel (website hosting and anonymous visit counts), Meta (advertising) and our delivery staff. We do not sell your data.</p>
      <h2>Payments</h2>
      <p>Card and UPI details are handled by Razorpay. We never see or store them.</p>
      <h2>Retention</h2>
      <p>We keep order records for as long as needed for accounting and tax laws, and delete marketing data when you withdraw consent.</p>
      <h2>Grievance officer</h2>
      <p>For any privacy question or complaint, contact us at +91 {site.supportPhone} or {site.supportEmail}. We will respond within 7 working days.</p>
    </Legal>
  );
}
