import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findProduct, visible, categories, priceLabel } from "@/data/products";
import { getStore } from "@/lib/store";
import { site } from "@/config/site";
import { inr } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";
import { AddToCart } from "@/components/AddToCart";
import { DeliveryCheck } from "@/components/DeliveryCheck";
import { ProductCard } from "@/components/ProductCard";

export const dynamicParams = true;

export async function generateStaticParams() {
  return visible((await getStore()).products).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = findProduct((await getStore()).products, (await params).slug);
  if (!p) return {};
  return {
    title: `${p.name} ${p.size}`,
    description: `${p.name} (${p.size}) by ${site.trademark}. ${p.short}`,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: `${p.name} | ${site.shortName}`, description: p.short, images: p.image ? [p.image] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const all = visible((await getStore()).products);
  const p = findProduct(all, (await params).slug);
  if (!p) notFound();
  const others = all.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 4);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    brand: { "@type": "Brand", name: site.trademark },
    ...(p.price !== null && {
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: p.price,
        availability: p.status === "available" ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
        url: `${site.url}/product/${p.slug}`,
      },
    }),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="container-x grid gap-8 pb-10 pt-6 md:grid-cols-2 md:gap-14 md:py-16">
        <div className="overflow-hidden rounded-2xl md:sticky md:top-24 md:self-start">
          <ProductImage p={p} priority sizes="(max-width: 768px) 100vw, 50vw" />
        </div>
        <div>
          <nav className="text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/shop" className="hover:text-gold">Shop</Link> / {categories.find((c) => c.id === p.category)?.label}
          </nav>
          <h1 className="mt-3 font-serif text-5xl leading-none">{p.name}</h1>
          <p className="mt-2 text-sm text-muted">{p.size}{p.badge ? ` · ${p.badge}` : ""}</p>
          <p className="mt-5 text-3xl font-semibold text-gold">{priceLabel(p)}</p>
          <p className="mt-6 leading-relaxed text-cream/80">{p.description}</p>
          <ul className="mt-5 space-y-2 text-sm text-cream/80">
            {p.highlights.map((h) => (
              <li key={h} className="flex gap-3"><span className="mt-2 h-1 w-3 shrink-0 bg-gold" />{h}</li>
            ))}
          </ul>
          <AddToCart p={p} />
          <div className="mt-8">
            <DeliveryCheck />
          </div>
          <div className="mt-6 rounded-xl border border-white/10 p-5 text-sm text-cream/75">
            <p className="font-medium text-cream">How to use</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Wash your face with the Ayurvedic soap provided.</li>
              <li>Pat dry with a soft cotton cloth and apply a small amount of cream.</li>
              <li>Leave overnight. Wait 10 minutes after applying before sleeping.</li>
              <li>Wash your face when you wake up.</li>
              <li>Always store the cream in the refrigerator.</li>
            </ol>
            <p className="mt-2">For external use only. Do a patch test before first use.</p>
          </div>
        </div>
      </section>
      {others.length > 0 && (
        <section className="container-x pb-28 md:pb-20">
          <h2 className="font-serif text-3xl">You may also like</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {others.map((o) => <ProductCard key={o.slug} p={o} />)}
          </div>
        </section>
      )}
    </>
  );
}
