"use client";

import Link from "next/link";
import { canOrder, type Product, priceLabel } from "@/data/products";
import { inr } from "@/lib/format";
import { ProductImage } from "./ProductImage";
import { useCart } from "./CartProvider";

export function ProductCard({ p, light = false }: { p: Product; light?: boolean }) {
  const { add } = useCart();
  const orderable = canOrder(p);
  return (
    <article className={`group flex flex-col overflow-hidden rounded-xl border ${light ? "border-deep/10 bg-white" : "border-line/10 bg-ink2"}`}>
      <Link href={`/product/${p.slug}`} className="relative block">
        <ProductImage p={p} />
        {p.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-deep">
            {p.badge}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/product/${p.slug}`}>
          <h3 className={`font-serif text-xl ${light ? "text-deep" : "text-cream"}`}>{p.name}</h3>
        </Link>
        <p className={`mt-1 text-xs ${light ? "text-deep/60" : "text-muted"}`}>{p.size}</p>
        <p className={`mt-2 line-clamp-2 text-sm ${light ? "text-deep/70" : "text-cream/70"}`}>{p.short}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className={`text-lg font-semibold ${light ? "text-deep" : "text-gold"}`}>{priceLabel(p)}</span>
          {orderable ? (
            <button onClick={() => add(p.slug)} className="btn-gold-sm" aria-label={`Add ${p.name} to cart`}>
              Add
            </button>
          ) : (
            p.status === "out-of-stock" ? (
              <span className="text-xs font-semibold uppercase tracking-wider text-red-700">Out of stock</span>
            ) : p.status === "on-request" ? (
              <Link href={`/product/${p.slug}`} className="btn-gold-sm">Ask</Link>
            ) : (
              <span className="text-xs uppercase tracking-wider text-muted">Coming soon</span>
            )
          )}
        </div>
      </div>
    </article>
  );
}
