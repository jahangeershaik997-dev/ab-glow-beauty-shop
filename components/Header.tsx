"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { BagIcon, CloseIcon, MenuIcon } from "./Icons";
import { useCart } from "./CartProvider";

const nav = [
  { href: "/shop", label: "Shop" },
  { href: "/#ritual", label: "How to use" },
  { href: "/stores", label: "Stores" },
  { href: "/#skin-guide", label: "Skin guide" },
  { href: "/#wholesale", label: "Wholesale" },
];

export function Header() {
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        scrolled ? "border-white/10 bg-ink/95 backdrop-blur" : "border-transparent bg-ink"
      }`}
    >
      <div className="container-x flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm text-cream/80 transition hover:text-gold">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/cart" className="relative grid h-11 w-11 place-items-center text-cream hover:text-gold" aria-label={`Cart, ${count} items`}>
            <BagIcon className="h-6 w-6" />
            {ready && count > 0 && (
              <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-semibold text-ink">
                {count}
              </span>
            )}
          </Link>
          <button
            className="grid h-11 w-11 place-items-center text-cream md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-white/10 bg-ink md:hidden" aria-label="Mobile">
          <div className="container-x flex flex-col py-2">
            {[...nav, { href: "/cart", label: "Cart" }].map((n) => (
              <Link key={n.href} href={n.href} className="border-b border-white/5 py-3.5 font-serif text-xl text-cream last:border-0">
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
