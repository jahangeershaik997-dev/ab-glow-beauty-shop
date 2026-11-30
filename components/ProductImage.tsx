import Image from "next/image";
import type { Product } from "@/data/products";

/** Real photo if `image` is set, otherwise a gold-on-dark jar placeholder. */
export function ProductImage({ p, priority = false, sizes = "(max-width: 768px) 50vw, 25vw" }: { p: Product; priority?: boolean; sizes?: string }) {
  if (p.image && /^https:\/\//.test(p.image)) {
    // Remote image URL validated in the dashboard. Plain <img> so any host works.
    return (
      <div className="relative aspect-square overflow-hidden bg-ink2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image} alt={`${p.name} ${p.size}`} loading={priority ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  }
  if (p.image) {
    return (
      <div className="relative aspect-square overflow-hidden bg-ink2">
        <Image src={p.image} alt={`${p.name} ${p.size}`} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  return (
    <div className="relative grid aspect-square place-items-center overflow-hidden bg-ink2" role="img" aria-label={`${p.name} ${p.size}, photo coming soon`}>
      <svg viewBox="0 0 200 200" className="h-3/4 w-3/4" aria-hidden="true">
        <rect x="52" y="58" width="96" height="22" rx="4" fill="#D4AF61" />
        <rect x="46" y="80" width="108" height="76" rx="10" fill="#F4EFE6" />
        <rect x="46" y="104" width="108" height="28" fill="#0B0F1A" />
        <text x="100" y="123" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fill="#D4AF61" letterSpacing="2">
          AB GLOW
        </text>
      </svg>
      <span className="absolute bottom-3 left-3 text-[10px] uppercase tracking-[0.2em] text-muted">{p.name}</span>
    </div>
  );
}
