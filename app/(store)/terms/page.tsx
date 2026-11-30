import type { Metadata } from "next";
import { site } from "@/config/site";
import { Legal } from "@/components/Legal";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Terms of Use", alternates: { canonical: "/terms" } };

export default async function Page() {
  const s = (await getStore()).settings;
  return (
    <Legal title="Terms of Use" updated="30 November 2026">
      <p>By using this website and placing an order, you agree to these terms.</p>
      <h2>Products</h2>
      <p>Our products are cosmetics for external use only. Results differ from person to person. Do a patch test before first use and stop using the product if irritation occurs. Product photos are for illustration.</p>
      <h2>Orders and prices</h2>
      <p>All prices are in Indian Rupees and include applicable taxes unless stated. Delivery (₹{s.deliveryFee}) and cold-pack (₹{s.coldPackFee}) fees are shown at checkout.{s.codEnabled ? ` Cash on delivery carries an extra fee of ₹${s.codFee}.` : ""} We may cancel an order if a product is out of stock or a price was shown in error; any payment made will be refunded.</p>
      <h2>Delivery</h2>
      <p>We deliver the same day within our service areas in Hyderabad and Nizamabad. Orders placed after {s.cutoffHour > 12 ? `${s.cutoffHour - 12} PM` : `${s.cutoffHour} AM`} are delivered the next morning. If we cannot confirm a serving store for your pincode, we will contact you before accepting the order. Our creams are fresh products and are packed with an ice pack; please refrigerate them on arrival.</p>
      <h2>Coupons</h2>
      <p>The first-order coupon {site.coupon.code} gives ₹{site.coupon.amount} off and can be used once per mobile number. Coupons cannot be exchanged for cash.</p>
      <h2>Trademark</h2>
      <p>{site.trademark} and its logo are trademarks of their owner. Do not copy or use them without permission.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Courts in Hyderabad, Telangana have jurisdiction.</p>
      <h2>Contact</h2>
      <p>+91 {site.supportPhone} · {site.supportEmail}</p>
    </Legal>
  );
}
