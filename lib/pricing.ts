import { site } from "@/config/site";
import { findProduct, type Product } from "@/data/products";
import type { DeliverySettings } from "./types";

export type CartLine = { slug: string; qty: number };
export type PaymentType = "online" | "cod" | "whatsapp";

export type Priced = {
  lines: { slug: string; name: string; size: string; price: number; qty: number; total: number }[];
  subtotal: number;
  deliveryFee: number;
  coldPackFee: number;
  codFee: number;
  discount: number;
  total: number;
};

/** Price a cart from the catalogue + settings. The server always re-prices with its own data. */
export function priceCart(
  store: { products: Product[]; settings: DeliverySettings },
  cart: CartLine[],
  opts: { payment: PaymentType; coupon?: string | null },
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
  const deliveryFee = has ? s.deliveryFee : 0;
  const coldPackFee = has ? s.coldPackFee : 0;
  const codFee = has && opts.payment === "cod" && s.codEnabled ? s.codFee : 0;
  const couponOk =
    !!opts.coupon && opts.coupon.trim().toUpperCase() === site.coupon.code && subtotal >= site.coupon.minSubtotal;
  const discount = couponOk ? Math.min(site.coupon.amount, subtotal) : 0;
  const total = subtotal + deliveryFee + coldPackFee + codFee - discount;
  return { lines, subtotal, deliveryFee, coldPackFee, codFee, discount, total };
}
