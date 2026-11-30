"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { inr } from "@/lib/format";
import { getLS } from "@/lib/storage";

type Last = { orderId: string; total: number; branch: string; branchPhone?: string; payment: string; eta: string; waLink?: string; items: { name: string; qty: number; total: number }[] };

export function OrderConfirmation({ id }: { id: string }) {
  const [o, setO] = useState<Last | null>(null);
  useEffect(() => {
    const l = getLS<Last | null>("ab_last_order", null);
    if (l && l.orderId === id) setO(l);
  }, [id]);
  return (
    <section className="container-x max-w-xl py-16 text-center md:py-24">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-gold text-gold" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m5 12 5 5 9-10" /></svg>
      </span>
      <p className="eyebrow mt-6">Thank you</p>
      <h1 className="h2 mt-3">Your order is placed.</h1>
      <p className="mt-4 text-cream/75">Order ID</p>
      <p className="mt-1 font-mono text-xl tracking-wider text-gold">{id}</p>
      <p className="mt-6 text-cream/80">We&apos;ll contact you on your phone about delivery.</p>
      {o && (
        <div className="mt-8 rounded-xl border border-white/10 bg-ink2 p-5 text-left text-sm">
          <ul className="space-y-1.5">
            {o.items.map((i) => (
              <li key={i.name} className="flex justify-between text-cream/85"><span>{i.name} × {i.qty}</span><span>{inr(i.total)}</span></li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-white/10 pt-3 font-semibold"><span>Total</span><span>{inr(o.total)}</span></div>
          <p className="mt-3 text-cream/70">{o.payment} · From our {o.branch} store · {o.eta}</p>
          <p className="mt-2 text-cream/70">Packed with an ice pack. Please refrigerate on arrival.</p>
        </div>
      )}
      {o?.waLink && (
        <div className="mt-8 rounded-xl border border-gold/40 p-5">
          <p className="text-sm text-cream/85">Final step: send your order to us on WhatsApp so we can confirm it.</p>
          <a href={o.waLink} target="_blank" rel="noopener" className="btn-gold mt-4 w-full">Send order on WhatsApp</a>
        </div>
      )}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <a href={`https://wa.me/${o?.branchPhone ? "91" + o.branchPhone : site.whatsappNumber}?text=${encodeURIComponent(`Hi, checking on my order ${id}`)}`} target="_blank" rel="noopener" className="btn-gold">Message us on WhatsApp</a>
        <Link href="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </section>
  );
}
