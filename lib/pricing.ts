import { site } from "@/config/site";
import { getProduct } from "@/data/products";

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

/** Price a cart from trusted catalogue data. Used by both client and server. */
export function priceCart(cart: CartLine[], opts: { payment: PaymentType; coupon?: string | null }): Priced {
  const lines = cart
    .map((l) => {
      const p = getProduct(l.slug);
      if (!p || p.price === null || p.status !== "available") return null;
      const qty = Math.max(1, Math.min(20, Math.floor(l.qty)));
      return { slug: p.slug, name: p.name, size: p.size, price: p.price, qty, total: p.price * qty };
    })
    .filter(Boolean) as Priced["lines"];
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const has = lines.length > 0;
  const deliveryFee = has ? site.delivery.fee : 0;
  const coldPackFee = has ? site.delivery.coldPackFee : 0;
  const codFee = has && opts.payment === "cod" && site.cod.enabled ? site.cod.fee : 0;
  const couponOk =
    !!opts.coupon &&
    opts.coupon.trim().toUpperCase() === site.coupon.code &&
    subtotal >= site.coupon.minSubtotal;
  const discount = couponOk ? Math.min(site.coupon.amount, subtotal) : 0;
  const total = subtotal + deliveryFee + coldPackFee + codFee - discount;
  return { lines, subtotal, deliveryFee, coldPackFee, codFee, discount, total };
}
