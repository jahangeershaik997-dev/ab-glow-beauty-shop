import { site } from "@/config/site";
import { findProduct, type Product } from "@/data/products";
import type { DeliverySettings } from "./types";
import type { PickupPoint } from "@/data/pickup-points";

export type CartLine = { slug: string; qty: number };
export type PaymentType = "online" | "cod" | "whatsapp";
export type Fulfilment = "delivery" | "pickup";

export type Priced = {
  lines: { slug: string; name: string; size: string; price: number; qty: number; total: number }[];
  subtotal: number;
  deliveryFee: number;
  coldPackFee: number;
  /** Pickup charge (pickup orders only; separate from the delivery fee). */
  pickupFee: number;
  codFee: number;
  discount: number;
  total: number;
};

/** Price a cart from the catalogue + settings. The server always re-prices with its own data. */
export function priceCart(
  store: { products: Product[]; settings: DeliverySettings },
  cart: CartLine[],
  opts: { payment: PaymentType; coupon?: string | null; fulfilment?: Fulfilment; pickup?: PickupPoint | null },
): Priced {
  const lines = cart
    .map((l) => {
      const p = findProduct(store.products, l.slug);
      if (!p || p.price === null || p.status !== "available") return null;
      const qty = Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1)));
      return { slug: p.slug, name: p.name, size: p.size, price: p.price, qty, total: p.price * qty };
    })
    .filter(Boolean) as Priced["lines"];
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const has = lines.length > 0;
  const s = store.settings;
  const pickup = opts.fulfilment === "pickup" ? opts.pickup || null : null;
  // Pickup: no delivery fee; its own pickup charge; cold pack only if the owner decided it applies;
  // no COD handling fee (payment is taken at the counter).
  const deliveryFee = has && !pickup ? s.deliveryFee : 0;
  // Undecided pickup fees are an error, never silently ₹0 (inactive points can't reach here).
  if (pickup && (pickup.pickupFee === null || !pickup.coldPackOnPickup || (pickup.coldPackOnPickup === "yes" && pickup.coldPackPickupFee === null)))
    throw new Error("Pickup fees are not configured for this pickup point.");
  const pickupFee = has && pickup ? (pickup.pickupFee as number) : 0;
  const coldPackFee = !has ? 0 : pickup ? (pickup.coldPackOnPickup === "yes" ? (pickup.coldPackPickupFee as number) : 0) : s.coldPackFee;
  const codFee = has && !pickup && opts.payment === "cod" && s.codEnabled ? s.codFee : 0;
  const couponOk =
    !!opts.coupon && opts.coupon.trim().toUpperCase() === site.coupon.code && subtotal >= site.coupon.minSubtotal;
  const discount = couponOk ? Math.min(site.coupon.amount, subtotal) : 0;
  const total = subtotal + deliveryFee + pickupFee + coldPackFee + codFee - discount;
  return { lines, subtotal, deliveryFee, coldPackFee, pickupFee, codFee, discount, total };
}
