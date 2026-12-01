"use client";

import Link from "next/link";
import { useState } from "react";
import { canOrder, type Product, priceLabel } from "@/data/products";
import { inr } from "@/lib/format";
import { ProductImage } from "./ProductImage";
import { useCart } from "./CartProvider";

export function ProductPicker({ products }: { products: Product[] }) {
  const [sel, setSel] = useState(products.find((p) => p.badge === "Signature")?.slug || products[0]?.slug);
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const p = products.find((x) => x.slug === sel)!;
  if (!p) return null;
  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-center">
      <div className="overflow-hidden rounded-2xl">
        <ProductImage p={p} sizes="(max-width: 768px) 100vw, 50vw" />
      </div>
      <div>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0" role="tablist" aria-label="Choose a cream">
          {products.map((x) => (
            <button
              key={x.slug}
              role="tab"
              aria-selected={x.slug === sel}
              onClick={() => { setSel(x.slug); setAdded(false); }}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-sm transition ${
                x.slug === sel ? "border-ink bg-ink text-gold" : "border-deep/20 text-deep hover:border-ink"
              }`}
            >
              {x.name.replace("Glow ", "")}
            </button>
          ))}
        </div>
        <h3 className="mt-6 font-serif text-4xl text-deep">{p.name}</h3>
        <p className="mt-1 text-sm text-deep/60">{p.size}{p.badge ? ` · ${p.badge}` : ""}</p>
        <p className="mt-4 text-deep/75">{p.description}</p>
        <p className="mt-5 text-3xl font-semibold text-deep">{priceLabel(p)}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {canOrder(p) ? (
            <button onClick={() => { add(p.slug); setAdded(true); }} className="inline-flex min-h-[48px] items-center rounded-full bg-ink px-7 font-semibold text-gold">
              {added ? "Added to cart" : "Add to cart"}
            </button>
          ) : (
            <span className="inline-flex min-h-[48px] items-center rounded-full border border-deep/20 px-7 text-deep/60">{p.status === "out-of-stock" ? "Out of stock" : p.status === "on-request" ? "Ask for price" : "Coming soon"}</span>
          )}
          {added ? (
            <Link href="/cart" className="btn-outline-dark min-h-[48px] px-6">Go to cart</Link>
          ) : (
            <Link href={`/product/${p.slug}`} className="btn-outline-dark min-h-[48px] px-6">Details</Link>
          )}
        </div>
      </div>
    </div>
  );
}
