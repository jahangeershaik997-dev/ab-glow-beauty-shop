import Link from "next/link";
import { site } from "@/config/site";
import { visible } from "@/data/products";
import { getStore } from "@/lib/store";
import { Reveal } from "@/components/Reveal";
import { ProductPicker } from "@/components/ProductPicker";
import { StoreCard } from "@/components/StoreCard";
import { BoltIcon, ShieldIcon, StoreIcon } from "@/components/Icons";

const reviews = [
  { name: "Customer name", area: "Barkas", text: "Placeholder review. Real customer reviews will appear here once collected." },
  { name: "Customer name", area: "Attapur", text: "Placeholder review. Share how the cream feels and how fast delivery was." },
  { name: "Customer name", area: "Santoshnagar", text: "Placeholder review. Replace with a genuine review from a verified buyer." },
];

const steps = [
  { n: "01", t: "Cleanse", d: "Wash your face with a gentle cleanser and pat dry with a soft towel." },
  { n: "02", t: "Apply", d: "Take a pea-sized amount and massage gently in upward strokes until absorbed." },
  { n: "03", t: "Glow", d: "Use every night. Keep your cream refrigerated and enjoy a fresh, healthy-looking glow." },
];

export default async function Home() {
  const { products, branches } = await getStore();
  const creams = products.filter((p) => p.category === "creams" && !p.hidden && p.price !== null);
  const visibleProducts = visible(products);
  const activeBranches = branches.filter((b) => b.active);
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container-x grid items-center gap-10 pb-16 pt-10 md:grid-cols-2 md:pb-24 md:pt-20">
          <div>
            <p className="eyebrow">Hyderabad skincare · Trademarked brand</p>
            <h1 className="mt-5 font-serif text-[3.25rem] leading-[0.95] text-cream md:text-7xl">
              Where glow meets <em className="text-gold">true beauty.</em>
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-cream/75">
              {site.trademark}. Fresh skincare made in small batches, packed cold and delivered to your door the same day.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/shop" className="btn-gold">Shop the creams</Link>
              <Link href="/stores" className="btn-outline">Find a store</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="aspect-[4/5] rounded-[2rem] border border-gold/25 bg-ink2 p-8">
              <svg viewBox="0 0 300 375" className="h-full w-full" role="img" aria-label="AB Glow cream jar">
                <circle cx="150" cy="170" r="120" fill="none" stroke="#D4AF61" strokeOpacity=".25" />
                <circle cx="150" cy="170" r="90" fill="none" stroke="#D4AF61" strokeOpacity=".15" />
                <rect x="80" y="160" width="140" height="34" rx="6" fill="#D4AF61" />
                <rect x="70" y="194" width="160" height="110" rx="14" fill="#F4EFE6" />
                <rect x="70" y="228" width="160" height="40" fill="#0B0F1A" />
                <text x="150" y="254" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" letterSpacing="3" fill="#D4AF61">AB GLOW</text>
              </svg>
            </div>
            <p className="absolute -bottom-4 left-6 rounded-full border border-gold/40 bg-ink px-4 py-2 text-xs text-cream/85">
              From ₹500 · 50 g
            </p>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-white/10 bg-ink2">
        <ul className="container-x grid grid-cols-3 divide-x divide-white/10 py-5 text-center">
          {[
            { i: <ShieldIcon />, t: "Trademarked brand" },
            { i: <StoreIcon />, t: "7 stores" },
            { i: <BoltIcon />, t: "Same-day delivery in Hyderabad" },
          ].map((x) => (
            <li key={x.t} className="flex flex-col items-center gap-2 px-2 text-[12px] leading-tight text-cream/85 md:flex-row md:justify-center md:text-sm">
              <span className="text-gold">{x.i}</span>
              {x.t}
            </li>
          ))}
        </ul>
      </section>

      {/* Product picker */}
      <section className="section bg-cream text-ink">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow !text-[#9a7a35]">Choose your glow</p>
            <h2 className="h2 mt-3 text-ink">Our creams. One ritual.</h2>
            <p className="mt-4 max-w-lg text-ink/70">Every AB Glow cream comes in a 50 g jar. Pick the one that suits your routine.</p>
          </Reveal>
          <Reveal delay={100} className="mt-10">
            <ProductPicker products={creams} />
          </Reveal>
          <div className="mt-10 text-center">
            <Link href="/shop" className="btn-outline-dark">View all {visibleProducts.length} products</Link>
          </div>
        </div>
      </section>

      {/* Ritual */}
      <section id="ritual" className="section scroll-mt-16">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow">The ritual</p>
            <h2 className="h2 mt-3">Cleanse. Apply. Glow.</h2>
          </Reveal>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.n} className="bg-ink p-7">
                <Reveal delay={i * 120}>
                  <span className="font-serif text-5xl text-gold">{s.n}</span>
                  <h3 className="mt-4 font-serif text-3xl">{s.t}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-cream/70">{s.d}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" className="section scroll-mt-16 border-t border-white/10 bg-ink2">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow">Reviews</p>
            <h2 className="h2 mt-3">Loved across Hyderabad.</h2>
          </Reveal>
          <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
            {reviews.map((r, i) => (
              <Reveal key={i} delay={i * 100} className="w-[82%] shrink-0 snap-start md:w-auto">
                <figure className="h-full rounded-xl border border-white/10 bg-ink p-6">
                  <div className="text-gold" aria-label="5 out of 5">★★★★★</div>
                  <blockquote className="mt-4 font-serif text-xl leading-snug text-cream">&ldquo;{r.text}&rdquo;</blockquote>
                  <figcaption className="mt-5 text-sm text-muted">{r.name} · {r.area}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Stores */}
      <section className="section bg-cream text-ink">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow !text-[#9a7a35]">Visit us</p>
            <h2 className="h2 mt-3 text-ink">{activeBranches.length} stores, open for you.</h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeBranches.slice(0, 3).map((b) => <StoreCard key={b.id} b={b} />)}
          </div>
          <div className="mt-8 text-center">
            <Link href="/stores" className="btn-outline-dark">See all {activeBranches.length} stores</Link>
          </div>
        </div>
      </section>

      {/* Order CTA */}
      <section className="section">
        <div className="container-x text-center">
          <Reveal>
            <p className="eyebrow">Order today</p>
            <h2 className="h2 mx-auto mt-3 max-w-2xl">Fresh, cold-packed and at your door in 1–3 hours.</h2>
            <p className="mx-auto mt-4 max-w-md text-cream/70">
              Same-day delivery across Hyderabad and Nizamabad. Orders after 6 PM arrive the next morning.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/shop" className="btn-gold">Order now</Link>
              <a href={`https://wa.me/${site.whatsappNumber}`} target="_blank" rel="noopener" className="btn-outline">Order on WhatsApp</a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
