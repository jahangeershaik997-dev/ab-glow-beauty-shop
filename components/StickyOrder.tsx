"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";

/** Mobile-only bottom bar. Hidden on cart/checkout where its own CTA exists. */
export function StickyOrder() {
  const path = usePathname();
  const { count, ready } = useCart();
  if (["/cart", "/checkout"].includes(path) || path.startsWith("/order") || path.startsWith("/product") || path.startsWith("/pickup")) return null;
  const href = ready && count > 0 ? "/cart" : "/shop";
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <Link href={href} className="btn-gold w-full">
        {ready && count > 0 ? `View cart (${count})` : "Order now"}
      </Link>
    </div>
  );
}
