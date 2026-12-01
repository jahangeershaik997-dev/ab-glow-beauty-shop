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

/** Order numbers look like AB500085-01: "AB" + delivery pincode + per-pincode sequence. */
export function orderIdFor(pincode: string, seq: number) {
  const pin = /^\d{6}$/.test(pincode) ? pincode : "000000";
  return `AB${pin}-${String(seq).padStart(2, "0")}`;
}

/** Next sequence for a pincode, from the order IDs already saved (AB<pin>-NN). */
export function nextSeq(existingIds: string[], pincode: string) {
  const re = new RegExp(`^AB${pincode}-(\\d+)$`);
  let max = 0;
  for (const id of existingIds) {
    const m = String(id).match(re);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

/**
 * Fallback only, used when the order could not be saved (e.g. WhatsApp order while the
 * Sheet is unreachable). The "X" marks a number that is not in the series.
 */
export function makeOrderId(pincode = "") {
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  const pin = /^\d{6}$/.test(pincode) ? pincode : "000000";
  return `AB${pin}-X${r}`;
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
    o.priced.deliveryFee ? `Delivery: ${inr(o.priced.deliveryFee)}` : "",
    o.priced.pickupFee ? `Pickup charge: ${inr(o.priced.pickupFee)}` : "",
    `Cold pack: ${inr(o.priced.coldPackFee)}`,
    o.priced.codFee ? `COD fee: ${inr(o.priced.codFee)}` : "",
    o.priced.discount ? `Coupon ${o.coupon}: -${inr(o.priced.discount)}` : "",
    `Total: ${inr(o.priced.total)}`,
    `Payment: ${o.payment}`,
    "",
    o.customer.name ? `Name: ${o.customer.name}` : "",
    `Phone: ${o.customer.phone}`,
    o.customer.address ? `Address: ${o.customer.address}` : "Address: I'll share my location here 📍",
    o.customer.landmark ? `Landmark: ${o.customer.landmark}` : "",
    o.customer.pincode ? `Pincode: ${o.customer.pincode}` : "",
    `Branch: ${o.branchName}`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}

export function waLink(text: string, number: string = site.orderWhatsappNumber) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
