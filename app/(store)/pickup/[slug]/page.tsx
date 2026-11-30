import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { site } from "@/config/site";
import { PICKUP_WAIT_NOTE, isPickupPublic, pickupDirections } from "@/data/pickup-points";
import { inr } from "@/lib/format";
import { PickupInterestForm } from "@/components/PickupInterestForm";

/**
 * Stable page for the villa banner QR code.
 * - Not operational (proposed/paused/incomplete): enquiry page, no address, noindex.
 * - Operational (owner set "ready" and all details filled): pickup details; address only if approved.
 */
export const revalidate = 60;

async function load(slug: string) {
  const store = await getStore();
  const p = store.pickupPoints.find((x) => x.slug === slug);
  return p ? { p, store, live: isPickupPublic(p) } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = await load((await params).slug);
  if (!r) return {};
  return r.live
    ? { title: `Collect from ${r.p.publicName}`, description: `Order AB Glow online and collect from ${r.p.publicName}${r.p.area ? `, ${r.p.area}` : ""}.`, alternates: { canonical: `/pickup/${r.p.slug}` } }
    : { title: "AB Glow in West Hyderabad", description: "Tell us where you are and we'll reply on WhatsApp.", robots: { index: false, follow: false } };
}

export default async function PickupPage({ params }: { params: Promise<{ slug: string }> }) {
  const r = await load((await params).slug);
  if (!r) notFound();
  const { p, store, live } = r;
  const directions = pickupDirections(p);
  if (!live)
    return (
      <section className="container-x max-w-xl py-12 md:py-20">
        <p className="eyebrow">West Hyderabad</p>
        <h1 className="h2 mt-3">AB Glow is coming closer to you.</h1>
        <p className="mt-4 text-cream/80">
          We&apos;re preparing a way for customers in Kukatpally, KPHB, Miyapur, Gachibowli and Kondapur to get AB Glow more easily.
          Pickup is <strong>not open yet</strong>. Leave your details and we&apos;ll reply on WhatsApp with what&apos;s available for your area today.
        </p>
        <div className="mt-8"><PickupInterestForm /></div>
        <p className="mt-8 text-sm text-muted">
          Prefer to chat now? <a className="text-gold underline" href={`https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent("Hi AB Glow, I saw your banner in West Hyderabad.")}`} target="_blank" rel="noopener">WhatsApp us</a>
          {" "}or <Link className="text-gold underline" href="/shop">browse the creams</Link>.
        </p>
      </section>
    );
  return (
    <section className="container-x max-w-2xl py-12 md:py-20">
      <p className="eyebrow">Order online · Collect here</p>
      <h1 className="h2 mt-3">{p.publicName}</h1>
      {p.area && <p className="mt-2 text-muted">{p.area}</p>}
      <div className="mt-6 space-y-3 rounded-xl border border-white/10 bg-ink2 p-5 text-cream/85">
        {p.addressApproved && p.address ? <p>{p.address}</p> : <p className="text-muted">The exact location is shared on WhatsApp once your order is confirmed.</p>}
        <p><span className="text-muted">Pickup hours:</span> {p.hours}</p>
        <p><span className="text-muted">Contact:</span> <a className="text-gold" href={`tel:+91${p.phone}`}>+91 {p.phone}</a></p>
        <p>{p.instructions}</p>
        {p.access === "confirmed-orders-only" && <p className="text-muted">Collection of confirmed orders only. Please order online first.</p>}
        <p><span className="text-muted">Pickup charge:</span> {inr(p.pickupFee ?? 0)}{p.coldPackOnPickup === "yes" ? ` + cold pack ${inr(store.settings.coldPackFee)}` : ""}</p>
        {directions && <a className="inline-block text-gold underline" href={directions} target="_blank" rel="noopener">Directions</a>}
        <p className="font-medium text-gold">{PICKUP_WAIT_NOTE}</p>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/shop" className="btn-gold">Order online</Link>
        <a href={`https://wa.me/91${p.phone}`} className="btn-outline" target="_blank" rel="noopener">WhatsApp {p.publicName}</a>
      </div>
    </section>
  );
}
