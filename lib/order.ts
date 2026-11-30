import { site } from "@/config/site";
import type { Priced } from "./pricing";
import { inr } from "./format";

export type Customer = {
  name: string;
  phone: string;
  address: string;
  pincode: string;
  landmark: string;
  area: string;
  /** Consent to WhatsApp messages about this order. */
  whatsappConsent: boolean;
  /** Separate, optional consent to offers/marketing. */
  marketingConsent?: boolean;
};

export function makeOrderId() {
  const d = new Date();
  const y = String(d.getFullYear()).slice(2);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AB${y}${m}${day}-${r}`;
}

export function whatsappOrderText(o: {
  orderId: string;
  customer: Customer;
  priced: Priced;
  branchName: string;
  payment: string;
  coupon?: string | null;
}) {
  const lines = o.priced.lines.map((l) => `- ${l.name} (${l.size}) x ${l.qty} = ${inr(l.total)}`);
  return [
    `New order ${o.orderId}`,
    "",
    ...lines,
    "",
    `Subtotal: ${inr(o.priced.subtotal)}`,
    `Delivery: ${inr(o.priced.deliveryFee)}`,
    `Cold pack: ${inr(o.priced.coldPackFee)}`,
    o.priced.codFee ? `COD fee: ${inr(o.priced.codFee)}` : "",
    o.priced.discount ? `Coupon ${o.coupon}: -${inr(o.priced.discount)}` : "",
    `Total: ${inr(o.priced.total)}`,
    `Payment: ${o.payment}`,
    "",
    `Name: ${o.customer.name}`,
    `Phone: ${o.customer.phone}`,
    `Address: ${o.customer.address}`,
    o.customer.landmark ? `Landmark: ${o.customer.landmark}` : "",
    `Pincode: ${o.customer.pincode}`,
    `Branch: ${o.branchName}`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}

export function waLink(text: string, number: string = site.whatsappNumber) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
