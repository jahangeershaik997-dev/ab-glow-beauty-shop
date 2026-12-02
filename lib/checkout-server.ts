import "server-only";
import { site } from "@/config/site";
import { isValidCoords, resolveDelivery, type AssignMode, type Assignment, type Coords, coarsen } from "./delivery";
import { isValidIndianPhone, normalizePhone } from "./format";
import { priceCart, type CartLine, type Fulfilment, type PaymentType } from "./pricing";
import { isPickupPublic, type PickupPoint } from "@/data/pickup-points";
import { couponUsed } from "./sheet";
import { findCoupon } from "./coupons";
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
  /** "delivery" (default) or "pickup" from an approved, active pickup point. */
  fulfilment?: Fulfilment;
  pickupPointId?: string;
  /** Latest campaign touch (first touch travels in `utm`). */
  latestUtm?: Record<string, string>;
  interestedArea?: string;
};

const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

type StoreT = Awaited<ReturnType<typeof getStore>>;

/** Pricing + coupon for pickup orders (no delivery assignment). */
async function finishCheckout(
  input: CheckoutInput,
  store: StoreT,
  phone: string,
  pincode: string,
  c: CheckoutInput["customer"],
  fulfilment: Fulfilment,
  pickup: PickupPoint | null,
) {
  let coupon = input.coupon?.trim().toUpperCase() || null;
  let couponNote = "";
  if (coupon && !findCoupon(store.settings.coupons, coupon)) {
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
  const priced = priceCart(store, input.cart || [], { payment: input.payment, coupon, fulfilment, pickup });
  if (priced.lines.length === 0) return { error: "Your cart is empty." };
  if (coupon && priced.discount === 0) coupon = null;
  if (typeof input.expectedTotal === "number" && input.expectedTotal !== priced.total)
    return {
      error: `Prices or fees were updated. Your new total is ₹${priced.total.toLocaleString("en-IN")}. Please review and place the order again.`,
      priceChanged: true as const,
      priced,
    };
  const assignment: Assignment = {
    status: "ok",
    zone: "Hyderabad",
    branch: { id: pickup!.id, name: pickup!.publicName, city: "Hyderabad", phones: [pickup!.phone], address: "", lat: null, lng: null, coordsVerified: false, mapsUrl: "", active: true },
    method: "pincode",
    label: "Serving branch",
    reason: `Collect from pickup point: ${pickup!.publicName}`,
  };
  return {
    ok: true as const,
    phone,
    pincode,
    fulfilment,
    pickup,
    assignment,
    branch: assignment.branch,
    clientBranchMismatch: false,
    priced,
    coupon,
    couponNote,
    store,
    customer: {
      name: clip(c.name, 80),
      address: clip(c.address, 600),
      landmark: clip(c.landmark, 120),
      area: clip(c.area, 80),
      whatsappConsent: !!c.whatsappConsent,
      marketingConsent: !!c.marketingConsent,
    },
  };
}

export async function validateCheckout(input: CheckoutInput) {
  const store = await getStore();
  const c = input.customer;
  const fulfilment: Fulfilment = input.fulfilment === "pickup" ? "pickup" : "delivery";
  let pickup: PickupPoint | null = null;
  if (fulfilment === "pickup") {
    pickup = store.pickupPoints.find((p) => p.id === input.pickupPointId) || null;
    // Only approved, active pickup points can take orders.
    if (!pickup || !isPickupPublic(pickup)) return { error: "That pickup point is not taking orders right now. Please choose delivery." };
    if (input.payment === "online") return { error: "Online payment is not available for pickup yet. Choose pay at pickup or WhatsApp." };
  }
  // Only the mobile number is required. Name, address and pincode are optional:
  // without them the order is saved as "To confirm" and finished on WhatsApp.
  if (!c) return { error: "Please enter your mobile number." };
  if (!isValidIndianPhone(c.phone || "")) return { error: "Please enter a valid 10-digit mobile number." };
  if (!["online", "cod", "whatsapp"].includes(input.payment)) return { error: "Choose a payment option." };
  const phone = normalizePhone(c.phone);
  const pincode = fulfilment === "pickup" ? pickup!.pincode : clip(c.pincode, 6);

  if (fulfilment === "pickup") {
    const r = await finishCheckout(input, store, phone, pincode, c, fulfilment, pickup);
    return r;
  }

  const mode: AssignMode = input.assignMode === "location" ? "location" : "pincode";
  const coords = mode === "location" && isValidCoords(input.coords) ? coarsen(input.coords) : null;
  const assignment: Assignment = /^\d{6}$/.test(pincode)
    ? resolveDelivery(store, { pincode, mode, coords })
    : ({ status: "contact", message: "We'll confirm delivery with you on WhatsApp.", reason: "No pincode given." } as unknown as Assignment);

  if (assignment.status === "invalid") return { error: assignment.message };
  if (assignment.status === "unsupported") return { error: "Not delivering to this pincode yet." };
  // Without a confirmed serving branch the only option is to contact us (WhatsApp).
  if (assignment.status !== "ok" && input.payment !== "whatsapp")
    return { error: `${assignment.message} You can still send your order on WhatsApp and we will confirm.` };

  if (input.payment === "cod" && !store.settings.codEnabled) return { error: "Cash on delivery is not available." };

  let coupon = input.coupon?.trim().toUpperCase() || null;
  let couponNote = "";
  if (coupon && !findCoupon(store.settings.coupons, coupon)) {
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
  const priced = priceCart(store, input.cart || [], { payment: input.payment, coupon, fulfilment: "delivery" });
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
    fulfilment,
    pickup: null as PickupPoint | null,
    assignment,
    branch: assignment.status === "ok" ? assignment.branch : null,
    clientBranchMismatch: !!input.branchId && assignment.status === "ok" && input.branchId !== assignment.branch.id,
    priced,
    coupon,
    couponNote,
    store,
    customer: {
      name: clip(c.name, 80),
      address: clip(c.address, 600),
      landmark: clip(c.landmark, 120),
      area: clip(c.area, 80),
      whatsappConsent: !!c.whatsappConsent,
      marketingConsent: !!c.marketingConsent,
    },
  };
}
