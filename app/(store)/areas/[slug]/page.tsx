import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { areaPages } from "@/data/areas";
import { getStore } from "@/lib/store";
import { resolveDelivery, deliveryEta } from "@/lib/delivery";
import { inr } from "@/lib/format";
import { PickupInterestForm } from "@/components/PickupInterestForm";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const area = areaPages.find((x) => x.slug === slug);
  if (!area) return {};
  return {
    title: `AB Glow in ${area.name}`,
    description: `How to get AB Glow creams in ${area.name}, Hyderabad.`,
    // Drafts stay out of search until the owner publishes them.
    robots: area.published ? undefined : { index: false, follow: false },
    alternates: area.published ? { canonical: `/areas/${area.slug}` } : undefined,
  };
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const area = areaPages.find((x) => x.slug === slug);
  if (!area || !area.intro) notFound();
  const store = await getStore();
  // "Same-day delivery" only if EVERY pincode for this area has a confirmed serving branch.
  const results = area.pincodes.map((p) => resolveDelivery(store, { pincode: p }));
  const covered = results.length > 0 && results.every((r) => r.status === "ok");
  const eta = deliveryEta(store.settings);
  return (
    <article className="container-x max-w-2xl py-12 md:py-20">
      <p className="eyebrow">{area.name} · Hyderabad</p>
      <h1 className="h2 mt-3">{covered ? `Same-day AB Glow delivery in ${area.name}` : `AB Glow for ${area.name}`}</h1>
      <p className="mt-5 leading-relaxed text-cream/85">{area.intro}</p>
      <div className="mt-6 rounded-xl border border-gold/30 p-5 text-sm text-cream/85">
        {covered ? (
          <>
            <p className="font-medium text-gold">{eta.label}</p>
            <p className="mt-1">Delivery {inr(store.settings.deliveryFee)} + cold pack {inr(store.settings.coldPackFee)}. Orders after the daily cut-off arrive the next morning.</p>
          </>
        ) : (
          <p>
            We haven&apos;t confirmed same-day delivery to {area.name} yet. Leave your details below, or check your pincode at checkout, and we&apos;ll tell you what&apos;s possible for your address.
          </p>
        )}
      </div>
      {area.sections.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="font-serif text-2xl">{s.heading}</h2>
          <p className="mt-2 leading-relaxed text-cream/80">{s.body}</p>
        </section>
      ))}
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/shop" className="btn-gold">See the creams</Link>
        {area.slug === "kukatpally" && <Link href="/pickup/kukatpally" className="ml-3 underline">Kukatpally pickup point</Link>}
      </div>
      {!covered && (
        <div className="mt-10">
          <h2 className="font-serif text-2xl">Tell us you&apos;re in {area.name}</h2>
          <div className="mt-4"><PickupInterestForm /></div>
        </div>
      )}
    </article>
  );
}
