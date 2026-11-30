"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdmin, useAdminApi } from "./AdminContext";

const items: { href: string; label: string; owner?: boolean }[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/follow-ups", label: "Follow-ups" },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products", owner: true },
  { href: "/admin/branches", label: "Branches & delivery", owner: true },
  { href: "/admin/reports", label: "Reports", owner: true },
  { href: "/admin/marketing", label: "Marketing", owner: true },
  { href: "/admin/campaign-links", label: "Campaign links", owner: true },
  { href: "/admin/staff", label: "Staff", owner: true },
];

export function AdminNav() {
  const path = usePathname();
  const api = useAdminApi();
  const { role, name } = useAdmin();
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/admin" className="font-serif text-lg text-cream">
          AB Glow <span className="text-gold">CRM</span>
        </Link>
        <div className="flex items-center gap-2 text-sm">
          <span className="hidden text-muted sm:inline">
            {name} · {role === "owner" ? "Owner" : "Operator"}
          </span>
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
        {items
          .filter((i) => !i.owner || role === "owner")
          .map((i) => (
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
