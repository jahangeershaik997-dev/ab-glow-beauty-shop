"use client";

import { useState } from "react";
import { categories, type Category, type Product } from "@/data/products";
import { ProductCard } from "./ProductCard";

export function ShopGrid({ products }: { products: Product[] }) {
  const [cat, setCat] = useState<Category | "all">("all");
  const list = cat === "all" ? products : products.filter((p) => p.category === cat);
  const tabs = [{ id: "all" as const, label: "All" }, ...categories];
  return (
    <>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0" role="tablist" aria-label="Filter by category">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={cat === t.id}
            onClick={() => setCat(t.id)}
            className={`shrink-0 rounded-full border px-4 py-2.5 text-sm transition ${
              cat === t.id ? "border-gold bg-gold text-ink" : "border-white/15 text-cream/80 hover:border-gold/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {list.map((p) => <ProductCard key={p.slug} p={p} />)}
        </div>
      ) : (
        <p className="mt-12 rounded-xl border border-white/10 bg-ink2 p-8 text-center text-cream/70">
          Coming soon. These products will be available online shortly. Visit any of our stores to ask about them.
        </p>
      )}
    </>
  );
}
