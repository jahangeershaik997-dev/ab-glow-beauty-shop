import type { Metadata } from "next";
import { visible } from "@/data/products";
import { getStore } from "@/lib/store";
import { ShopGrid } from "@/components/ShopGrid";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop AB Glow creams, soaps, face washes and combo kits. Same-day delivery in Hyderabad.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const visibleProducts = visible((await getStore()).products);
  return (
    <section className="container-x py-10 md:py-16">
      <p className="eyebrow">Shop</p>
      <h1 className="h2 mt-3">All products</h1>
      <p className="mt-3 max-w-lg text-cream/70">Fresh stock, packed cold and delivered the same day across Hyderabad and Nizamabad.</p>
      <div className="mt-8">
        <ShopGrid products={visibleProducts} />
      </div>
    </section>
  );
}
