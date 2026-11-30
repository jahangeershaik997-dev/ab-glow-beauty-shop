import "server-only";
import { site } from "@/config/site";
import { getBranch } from "@/data/branches";
import { resolveDelivery } from "./delivery";
import { isValidIndianPhone, normalizePhone } from "./format";
import { priceCart, type CartLine, type PaymentType } from "./pricing";
import { couponUsed } from "./sheet";
import type { Customer } from "./order";

export type CheckoutInput = {
  cart: CartLine[];
  customer: Customer;
  payment: PaymentType;
  coupon?: string | null;
  branchId?: string;
  utm?: Record<string, string>;
};

export async function validateCheckout(input: CheckoutInput) {
  const c = input.customer;
  if (!c || !c.name?.trim() || !c.address?.trim()) return { error: "Please fill in your name and address." };
  if (!isValidIndianPhone(c.phone || "")) return { error: "Please enter a valid 10-digit mobile number." };
  const phone = normalizePhone(c.phone);
  const delivery = resolveDelivery(String(c.pincode || "").trim());
  if (!delivery.ok) return { error: "Not delivering here yet." };
  let branch = delivery.branch;
  // Accept a client-chosen branch (from geolocation) only within the same zone.
  const chosen = input.branchId ? getBranch(input.branchId) : undefined;
  if (chosen && chosen.city === delivery.zone) branch = chosen;

  if (input.payment === "cod" && !site.cod.enabled) return { error: "Cash on delivery is not available." };

  let coupon = input.coupon?.trim().toUpperCase() || null;
  let couponNote = "";
  if (coupon && coupon !== site.coupon.code) {
    coupon = null;
    couponNote = "Invalid coupon";
  }
  if (coupon && (await couponUsed(phone))) {
    coupon = null;
    couponNote = "Coupon already used on this number";
  }
  const priced = priceCart(input.cart || [], { payment: input.payment, coupon });
  if (priced.lines.length === 0) return { error: "Your cart is empty." };
  if (coupon && priced.discount === 0) coupon = null;

  return { ok: true as const, phone, branch, zone: delivery.zone, priced, coupon, couponNote };
}
