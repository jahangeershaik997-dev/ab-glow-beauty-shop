import "server-only";
import { site } from "@/config/site";
import { isValidCoords, resolveDelivery, type AssignMode, type Assignment, type Coords, coarsen } from "./delivery";
import { isValidIndianPhone, normalizePhone } from "./format";
import { priceCart, type CartLine, type PaymentType } from "./pricing";
import { couponUsed } from "./sheet";
import { getStore } from "./store";
import type { Customer } from "./order";

export type CheckoutInput = {
  cart: CartLine[];
  customer: Customer;
  payment: PaymentType;
  coupon?: string | null;
  /** How the customer chose to be assigned. The server recomputes the branch itself. */
  assignMode?: AssignMode;
  coords?: Coords | null;
  /** Ignored except for logging a mismatch; never trusted. */
  branchId?: string;
  utm?: Record<string, string>;
  /** Total the customer was shown. If prices changed since, the order is refused. */
  expectedTotal?: number;
  /** Random key per checkout attempt; a retry with the same key returns the original order. */
  idempotencyKey?: string;
};

const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

export async function validateCheckout(input: CheckoutInput) {
  const store = await getStore();
  const c = input.customer;
  if (!c || clip(c.name, 80).length < 2 || clip(c.address, 400).length < 8)
    return { error: "Please fill in your name and full address." };
  if (!isValidIndianPhone(c.phone || "")) return { error: "Please enter a valid 10-digit mobile number." };
  if (!["online", "cod", "whatsapp"].includes(input.payment)) return { error: "Choose a payment option." };
  const phone = normalizePhone(c.phone);
  const pincode = clip(c.pincode, 6);

  const mode: AssignMode = input.assignMode === "location" ? "location" : "pincode";
  const coords = mode === "location" && isValidCoords(input.coords) ? coarsen(input.coords) : null;
  const assignment: Assignment = resolveDelivery(store, { pincode, mode, coords });

  if (assignment.status === "invalid") return { error: assignment.message };
  if (assignment.status === "unsupported") return { error: "Not delivering to this pincode yet." };
  // Without a confirmed serving branch the only option is to contact us (WhatsApp).
  if (assignment.status !== "ok" && input.payment !== "whatsapp")
    return { error: `${assignment.message} You can still send your order on WhatsApp and we will confirm.` };

  if (input.payment === "cod" && !store.settings.codEnabled) return { error: "Cash on delivery is not available." };

  let coupon = input.coupon?.trim().toUpperCase() || null;
  let couponNote = "";
  if (coupon && coupon !== site.coupon.code) {
    coupon = null;
    couponNote = "Invalid coupon";
  }
  if (coupon) {
    const used = await couponUsed(phone);
    if (used === true) {
      coupon = null;
      couponNote = "Coupon already used on this number";
    } else if (used === null) {
      return { error: "We could not check your coupon right now. Remove it or try again in a minute." };
    }
  }
  const priced = priceCart(store, input.cart || [], { payment: input.payment, coupon });
  if (priced.lines.length === 0) return { error: "Your cart is empty." };
  if (coupon && priced.discount === 0) coupon = null;
  if (typeof input.expectedTotal === "number" && input.expectedTotal !== priced.total)
    return {
      error: `Prices or fees were updated. Your new total is ₹${priced.total.toLocaleString("en-IN")}. Please review and place the order again.`,
      priceChanged: true as const,
      priced,
    };

  return {
    ok: true as const,
    phone,
    pincode,
    assignment,
    branch: assignment.status === "ok" ? assignment.branch : null,
    clientBranchMismatch: !!input.branchId && assignment.status === "ok" && input.branchId !== assignment.branch.id,
    priced,
    coupon,
    couponNote,
    store,
    customer: {
      name: clip(c.name, 80),
      address: clip(c.address, 400),
      landmark: clip(c.landmark, 120),
      area: clip(c.area, 80),
      whatsappConsent: !!c.whatsappConsent,
      marketingConsent: !!c.marketingConsent,
    },
  };
}
