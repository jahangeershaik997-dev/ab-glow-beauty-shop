import Link from "next/link";
import { site } from "@/config/site";
import { visible } from "@/data/products";
import { getStore } from "@/lib/store";
import { Reveal } from "@/components/Reveal";
import { ProductPicker } from "@/components/ProductPicker";
import { StoreCard } from "@/components/StoreCard";
import { BoltIcon, ShieldIcon, StoreIcon } from "@/components/Icons";

const steps = [
  { n: "01", t: "Cleanse", d: "Wash your face thoroughly with the Ayurvedic soap provided." },
  { n: "02", t: "Apply", d: "Pat dry with a soft cotton cloth and apply a small amount of cream." },
  { n: "03", t: "Rest", d: "Leave it on overnight. Wait 10 minutes after applying before you sleep." },
  { n: "04", t: "Refresh", d: "Wash your face when you wake up in the morning." },
  { n: "05", t: "Store cold", d: "Always keep your cream in the refrigerator." },
];

const skinGuide = [
  { t: "Dry skin", d: "AB Special and Saffron Cream" },
  { t: "Oily skin", d: "Golden Edition and AB Avocado" },
  { t: "Combination skin", d: "AB King (men) and AB Queen (women)" },
  { t: "All skin types", d: "Saffron Cream" },
];

const ingredients = [
  { t: "Saffron", d: "Premium brightening care" },
  { t: "Avocado", d: "Rich nourishment" },
  { t: "Vitamin E", d: "Supports the skin barrier" },
  { t: "Aloe vera", d: "Soothing hydration" },
  { t: "Herbal extracts", d: "Carefully chosen botanicals" },
];

export default async function Home() {
  const { products, branches } = await getStore();
  const creams = products.filter((p) => p.category === "creams" && !p.hidden && p.price !== null);
  const visibleProducts = visible(products);
  const activeBranches = branches.filter((b) => b.active);
  return (
    <>
      {/* Hero */}
      <section className="band relative overflow-hidden">
        <div className="container-x grid items-center gap-10 pb-16 pt-10 md:grid-cols-2 md:pb-24 md:pt-20">
          <div>
            <p className="eyebrow">Hyderabad skincare · Trademarked brand</p>
            <h1 className="mt-5 font-serif text-[3.25rem] leading-[0.95] text-cream md:text-7xl">
              Where glow meets <em className="text-gold">true beauty.</em>
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-cream/75">
              {site.trademark}. Premium night creams, each with a free Ayurvedic soap, stored cold and delivered to your door.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/shop" className="btn-gold">Shop the creams</Link>
              <Link href="/stores" className="btn-outline">Find a store</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <Link href="/product/golden-edition" className="group relative block aspect-[4/5] overflow-hidden rounded-[2rem] border border-gold/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/products/ab-golden-edition-cream.jpg"
                alt="AB Glow Golden Edition Cream, our best seller"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                fetchPriority="high"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/70 to-transparent p-6 pt-16">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">Best seller</span>
                <span className="mt-1 block font-serif text-2xl text-cream">Golden Edition Cream</span>
                <span className="mt-1 block text-sm text-cream/75">Free Ayurvedic soap included</span>
              </span>
            </Link>
            {creams.length > 0 && <p className="absolute -bottom-4 left-6 rounded-full border border-gold/40 bg-ink px-4 py-2 text-xs text-cream/85">
              From ₹{Math.min(...creams.map((c) => c.price ?? Infinity)).toLocaleString("en-IN")} · 50 g
            </p>}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-line/10 bg-ink2">
        <ul className="container-x grid grid-cols-3 divide-x divide-line/10 py-5 text-center">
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
      <section className="section bg-ink2">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow !text-[#9a7a35]">Choose your glow</p>
            <h2 className="h2 mt-3 text-deep">Our creams. One ritual.</h2>
            <p className="mt-4 max-w-lg text-deep/70">Every AB Glow cream comes in a 50 g jar. Pick the one that suits your routine.</p>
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
            <p className="eyebrow">How to use</p>
            <h2 className="h2 mt-3">Five simple steps, every night.</h2>
          </Reveal>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line/10 bg-line/10 md:grid-cols-5">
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

      {/* Free soap */}
      <section className="border-y border-gold/30 bg-gold/10">
        <div className="container-x flex flex-col items-center gap-2 py-8 text-center md:flex-row md:justify-center md:gap-6">
          <p className="eyebrow">Included free</p>
          <p className="font-serif text-2xl text-cream md:text-3xl">Every AB Glow cream comes with a free Ayurvedic soap.</p>
        </div>
      </section>

      {/* Skin type guide */}
      <section id="skin-guide" className="section scroll-mt-16 border-t border-line/10 bg-ink2">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow">Skin type guide</p>
            <h2 className="h2 mt-3">Find the right cream for your skin.</h2>
          </Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {skinGuide.map((g, i) => (
              <Reveal key={g.t} delay={i * 80}>
                <div className="h-full rounded-xl border border-line/10 bg-ink p-6">
                  <p className="font-serif text-2xl text-gold">{g.t}</p>
                  <p className="mt-2 text-cream/80">{g.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted">Not sure? <a className="text-gold underline" href={`https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent("Hi, which AB Glow cream suits my skin?")}`} target="_blank" rel="noopener" data-wa="skin-guide">Ask us on WhatsApp</a>. Do a patch test before first use.</p>
        </div>
      </section>

      {/* Ingredients */}
      <section className="section">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow">Ingredients</p>
            <h2 className="h2 mt-3">Care from nature.</h2>
            <p className="mt-3 max-w-xl text-cream/70">Key ingredients used across our range. Each jar&apos;s label lists its exact ingredients.</p>
          </Reveal>
          <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-5">
            {ingredients.map((g) => (
              <li key={g.t} className="rounded-xl border border-line/10 p-5">
                <p className="font-serif text-xl text-cream">{g.t}</p>
                <p className="mt-1 text-sm text-muted">{g.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Founder */}
      <section id="founder" className="band section scroll-mt-16">
        <div className="container-x grid items-center gap-10 md:grid-cols-[320px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/founder.jpg" alt="Abdullah Baakra, founder of AB Glow and Beauty Cream" className="mx-auto aspect-[4/5] w-full max-w-xs rounded-2xl object-cover" loading="lazy" />
          <Reveal>
            <p className="eyebrow">Meet our founder</p>
            <h2 className="h2 mt-3">Abdullah Baakra</h2>
            <p className="mt-2 text-gold">Founder &amp; Director, AB Glow and Beauty Cream™</p>
            <p className="mt-5 max-w-xl leading-relaxed text-cream/80">Our mission is to provide premium skincare products with quality, trust and customer satisfaction.</p>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <a className="btn-gold-sm" href="tel:+916305927791">Call 63059 27791</a>
              <a className="rounded-full border border-line/15 px-4 py-2 text-cream/85 hover:border-gold" href="tel:+919703029504">Call 97030 29504</a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Wholesale */}
      <section id="wholesale" className="section scroll-mt-16">
        <div className="container-x rounded-2xl border border-gold/30 p-8 text-center md:p-12">
          <p className="eyebrow">Wholesale &amp; dealership</p>
          <h2 className="h2 mx-auto mt-3 max-w-2xl">Become an AB Glow partner.</h2>
          <p className="mx-auto mt-3 max-w-xl text-cream/70">Shops, salons and distributors are welcome to enquire about wholesale and dealership.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a className="btn-gold" href={`https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent("Hi, I'm interested in AB Glow wholesale/dealership.")}`} target="_blank" rel="noopener" data-wa="wholesale">Wholesale enquiry</a>
            <a className="rounded-full border border-line/15 px-6 py-3 text-cream/85 hover:border-gold" href="tel:+916305927791">Call us</a>
          </div>
        </div>
      </section>

      {/* Stores */}
      <section className="section bg-ink2">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow !text-[#9a7a35]">Visit us</p>
            <h2 className="h2 mt-3 text-deep">{activeBranches.length} stores, open for you.</h2>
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
              <a href={`https://wa.me/${site.orderWhatsappNumber}`} target="_blank" rel="noopener" className="btn-outline">Order on WhatsApp</a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
