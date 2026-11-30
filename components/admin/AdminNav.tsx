"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdmin, useAdminApi } from "./AdminContext";

type Item = { href: string; label: string; icon: string; owner?: boolean };
const groups: { title: string; items: Item[] }[] = [
  { title: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: "◆" }] },
  {
    title: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: "▣" },
      { href: "/admin/customers", label: "Customers", icon: "◉" },
    ],
  },
  {
    title: "Engage",
    items: [
      { href: "/admin/enquiries", label: "Enquiries", icon: "✉" },
      { href: "/admin/follow-ups", label: "Follow-ups", icon: "↻" },
    ],
  },
  {
    title: "Grow",
    items: [
      { href: "/admin/marketing", label: "Marketing", icon: "↗", owner: true },
      { href: "/admin/campaign-links", label: "Campaign links", icon: "⌗", owner: true },
      { href: "/admin/reports", label: "Reports", icon: "▤", owner: true },
    ],
  },
  {
    title: "Setup",
    items: [
      { href: "/admin/products", label: "Products", icon: "✦", owner: true },
      { href: "/admin/branches", label: "Branches & delivery", icon: "⌂", owner: true },
      { href: "/admin/staff", label: "Staff", icon: "☰", owner: true },
    ],
  },
];

/** Power-Apps-style shell: left sidebar on desktop, command bar on top, pill nav on mobile. */
export function AdminNav() {
  const path = usePathname();
  const api = useAdminApi();
  const { role, name } = useAdmin();
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  const visible = groups.map((g) => ({ ...g, items: g.items.filter((i) => !i.owner || role === "owner") })).filter((g) => g.items.length);
  const current = visible.flatMap((g) => g.items).find((i) => active(i.href));
  const signOut = async () => {
    await api("/api/admin/logout", "POST");
    window.location.href = "/admin/login";
  };
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-gold/20 bg-[#08132a] md:flex" aria-label="Admin">
        <Link href="/admin" className="block border-b border-gold/20 px-5 py-5">
          <span className="block font-serif text-lg leading-tight text-cream">AB Glow</span>
          <span className="text-[11px] uppercase tracking-[0.25em] text-gold">Beauty CRM</span>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {visible.map((g) => (
            <div key={g.title} className="mb-4">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold/70">{g.title}</p>
              {g.items.map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={active(i.href) ? "page" : undefined}
                  className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                    active(i.href) ? "bg-gold/15 text-cream before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-gold" : "text-cream/70 hover:bg-white/5 hover:text-cream"
                  }`}
                >
                  <span className={`w-4 text-center ${active(i.href) ? "text-gold" : "text-cream/40"}`} aria-hidden>{i.icon}</span>
                  {i.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-gold/20 p-4 text-sm">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gold font-semibold text-ink">{(name || "?").slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-cream">{name}</p>
              <p className="text-xs text-muted">{role === "owner" ? "Owner" : "Branch staff"}</p>
            </div>
          </div>
          <button className="mt-3 w-full rounded-lg border border-white/15 py-1.5 text-cream/80 hover:border-gold" onClick={signOut}>Sign out</button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-gold/20 bg-ink/95 backdrop-blur md:ml-60">
        <div className="flex items-center justify-between gap-2 px-4 py-3 md:px-8">
          <div className="min-w-0">
            <Link href="/admin" className="font-serif text-lg text-cream md:hidden">
              AB Glow <span className="text-gold">CRM</span>
            </Link>
            <p className="hidden text-xs text-muted md:block">
              AB Glow CRM <span className="text-gold/60">/</span> <span className="text-cream">{current?.label || "Record"}</span>
            </p>
          </div>
          <button className="rounded-full border border-white/15 px-3 py-1.5 text-sm text-cream/80 hover:border-gold md:hidden" onClick={signOut}>Sign out</button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="Admin">
          {visible.flatMap((g) => g.items).map((i) => (
            <Link key={i.href} href={i.href} className={`shrink-0 rounded-full px-3.5 py-2 text-sm ${active(i.href) ? "bg-gold text-ink" : "text-cream/75 hover:bg-white/5"}`}>
              {i.label}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
