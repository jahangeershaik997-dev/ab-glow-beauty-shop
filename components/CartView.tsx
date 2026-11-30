"use client";

import Link from "next/link";
import { site } from "@/config/site";
import { findProduct } from "@/data/products";
import { useStore } from "./StoreProvider";
import { priceCart } from "@/lib/pricing";
import { inr } from "@/lib/format";
import { useCart } from "./CartProvider";
import { ProductImage } from "./ProductImage";

export function CartView() {
  const { lines, setQty, remove, ready } = useCart();
  const store = useStore();
  const priced = priceCart(store, lines, { payment: "online" });

  if (!ready) return <div className="container-x min-h-[60vh] py-16" />;
  if (!priced.lines.length)
    return (
      <section className="container-x py-20 text-center">
        <h1 className="h2">Your cart is empty</h1>
        <p className="mt-3 text-cream/70">Find your glow in our cream collection.</p>
        <Link href="/shop" className="btn-gold mt-8">Shop now</Link>
      </section>
    );

  return (
    <section className="container-x grid gap-10 py-10 md:grid-cols-[1fr_360px] md:py-16">
      <div>
        <h1 className="h2">Cart</h1>
        <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
          {priced.lines.map((l) => {
            const p = findProduct(store.products, l.slug)!;
            return (
              <li key={l.slug} className="flex gap-4 py-5">
                <Link href={`/product/${l.slug}`} className="w-24 shrink-0 overflow-hidden rounded-lg">
                  <ProductImage p={p} sizes="96px" />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="font-serif text-xl">{l.name}</p>
                      <p className="text-xs text-muted">{l.size} · {inr(l.price)}</p>
                    </div>
                    <p className="font-semibold text-gold">{inr(l.total)}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex h-10 items-center rounded-full border border-white/15">
                      <button className="h-10 w-10 text-lg" onClick={() => setQty(l.slug, l.qty - 1)} aria-label={`Decrease ${l.name}`}>−</button>
                      <span className="w-6 text-center tabular-nums">{l.qty}</span>
                      <button className="h-10 w-10 text-lg" onClick={() => setQty(l.slug, l.qty + 1)} aria-label={`Increase ${l.name}`}>+</button>
                    </div>
                    <button onClick={() => remove(l.slug)} className="py-2 text-xs text-muted underline hover:text-cream">Remove</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="h-fit rounded-xl border border-white/10 bg-ink2 p-6 md:sticky md:top-24">
        <h2 className="font-serif text-2xl">Summary</h2>
        <dl className="mt-5 space-y-2.5 text-sm">
          <Row k="Subtotal" v={inr(priced.subtotal)} />
          <Row k="Same-day delivery" v={inr(priced.deliveryFee)} />
          <Row k="Cold pack" v={inr(priced.coldPackFee)} />
          <div className="border-t border-white/10 pt-3"><Row k="Total" v={inr(priced.total)} bold /></div>
        </dl>
        <p className="mt-4 text-xs text-muted">New here? Use {site.coupon.code} at checkout for ₹{site.coupon.amount} off your first order.</p>
        <Link href="/checkout" className="btn-gold mt-6 hidden w-full md:flex">Checkout</Link>
      </aside>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <Link href="/checkout" className="btn-gold w-full">Checkout · {inr(priced.total)}</Link>
      </div>
    </section>
  );
}

export function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "text-base font-semibold text-cream" : "text-cream/75"}`}>
      <dt>{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}
