"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminApi } from "./AdminContext";

const items = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/branches", label: "Branches & delivery" },
  { href: "/admin/customers", label: "Customers & leads" },
  { href: "/admin/reports", label: "Reports" },
];

export function AdminNav() {
  const path = usePathname();
  const api = useAdminApi();
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/admin" className="font-serif text-lg text-cream">
          AB Glow <span className="text-gold">Admin</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/" className="text-muted hover:text-cream" target="_blank">View shop</Link>
          <button
            className="rounded-full border border-white/15 px-3 py-1.5 text-cream/80 hover:border-gold"
            onClick={async () => {
              await api("/api/admin/logout", "POST");
              window.location.href = "/admin/login";
            }}
          >
            Sign out
          </button>
        </div>
      </div>
      <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2" aria-label="Admin">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`shrink-0 rounded-full px-3.5 py-2 text-sm ${active(i.href) ? "bg-gold text-ink" : "text-cream/75 hover:bg-white/5"}`}
          >
            {i.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
