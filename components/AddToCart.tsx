"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { canOrder, type Product } from "@/data/products";
import { inr } from "@/lib/format";
import { site } from "@/config/site";
import { track } from "@/lib/analytics";
import { useCart } from "./CartProvider";

export function AddToCart({ p }: { p: Product }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (p.price !== null) track.viewItem({ slug: p.slug, name: p.name, price: p.price });
  }, [p]);

  if (p.status === "on-request")
    return (
      <div className="mt-8 rounded-xl border border-gold/30 p-5">
        <p className="font-serif text-2xl text-gold">Price on request</p>
        <p className="mt-1 text-sm text-cream/70">Message us on WhatsApp for the price and availability.</p>
        <a
          className="btn-gold mt-4 w-full"
          data-wa="product"
          target="_blank"
          rel="noopener"
          href={`https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(`Hi, I'd like the price of ${p.name}.`)}`}
        >
          Ask on WhatsApp
        </a>
      </div>
    );

  if (p.status === "out-of-stock")
    return (
      <div className="mt-8 rounded-xl border border-red-500/30 p-5">
        <p className="font-serif text-2xl text-red-700">Out of stock right now</p>
        <p className="mt-1 text-sm text-cream/70">We&apos;re restocking. Message us and we&apos;ll tell you as soon as it&apos;s back.</p>
        <a
          className="btn-gold mt-4 w-full"
          data-wa="restock"
          target="_blank"
          rel="noopener"
          href={`https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(`Hi, please tell me when ${p.name} is back in stock.`)}`}
        >
          Notify me on WhatsApp
        </a>
      </div>
    );

  if (!canOrder(p))
    return (
      <div className="mt-8 rounded-xl border border-gold/30 p-5">
        <p className="font-serif text-2xl text-gold">New launch, coming soon</p>
        <p className="mt-1 text-sm text-cream/70">Pre-orders are not open yet. Follow us on Instagram for the launch date.</p>
      </div>
    );

  const bar = (
    <div className="flex items-center gap-3">
      <div className="flex h-12 items-center rounded-full border border-line/15">
        <button className="h-12 w-11 text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
        <span className="w-6 text-center tabular-nums" aria-live="polite">{qty}</span>
        <button className="h-12 w-11 text-xl" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Increase quantity">+</button>
      </div>
      {added ? (
        <Link href="/cart" className="btn-gold flex-1">Go to cart</Link>
      ) : (
        <button className="btn-gold flex-1" onClick={() => { add(p.slug, qty); setAdded(true); }}>
          Add to cart · {inr((p.price ?? 0) * qty)}
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className="mt-8 hidden md:block">{bar}</div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line/10 bg-ink/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {bar}
      </div>
    </>
  );
}
