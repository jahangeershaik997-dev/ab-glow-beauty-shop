"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
      { href: "/admin/reorders", label: "Reorders", icon: "⟳" },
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
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col band border-r border-gold/20 md:flex" aria-label="Admin">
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
                    active(i.href) ? "bg-gold/15 text-cream before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-gold" : "text-cream/70 hover:bg-line/5 hover:text-cream"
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
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gold font-semibold text-deep">{(name || "?").slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-cream">{name}</p>
              <p className="text-xs text-muted">{role === "owner" ? "Owner" : "Branch staff"}</p>
            </div>
          </div>
          <button className="mt-3 w-full rounded-lg border border-line/15 py-1.5 text-cream/80 hover:border-gold" onClick={signOut}>Sign out</button>
        </div>
      </aside>

      <header className="band sticky top-0 z-30 border-b border-gold/20 md:ml-60">
        <div className="flex items-center justify-between gap-2 px-4 py-3 md:px-8">
          <div className="min-w-0">
            <Link href="/admin" className="font-serif text-lg text-cream md:hidden">
              AB Glow <span className="text-gold">CRM</span>
            </Link>
            <p className="hidden text-xs text-muted md:block">
              AB Glow CRM <span className="text-gold/60">/</span> <span className="text-cream">{current?.label || "Record"}</span>
            </p>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gold font-semibold text-deep md:hidden" aria-label={name}>{(name || "?").slice(0, 1).toUpperCase()}</span>
        </div>
      </header>
      <MobileTabBar items={visible.flatMap((g) => g.items)} active={active} name={name} role={role} signOut={signOut} />
    </>
  );
}

const TABS = ["/admin", "/admin/orders", "/admin/enquiries", "/admin/customers"];

/** Sales-app style bottom navigation for phones: 4 main tabs + "More" sheet. */
function MobileTabBar({ items, active, name, role, signOut }: { items: Item[]; active: (h: string) => boolean; name: string; role: string; signOut: () => void }) {
  const [open, setOpen] = useState(false);
  const tabs = TABS.map((h) => items.find((i) => i.href === h)).filter(Boolean) as Item[];
  const more = items.filter((i) => !TABS.includes(i.href));
  const moreActive = more.some((i) => active(i.href));
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-label="More">
          <button className="absolute inset-0 bg-black/40" aria-label="Close" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-ink2 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line/20" />
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gold font-semibold text-deep">{(name || "?").slice(0, 1).toUpperCase()}</span>
              <div><p className="font-medium text-cream">{name}</p><p className="text-xs text-muted">{role === "owner" ? "Owner" : "Branch staff"}</p></div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {more.map((i) => (
                <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-xs ${active(i.href) ? "border-gold bg-gold/10 text-cream" : "border-line/10 text-cream/80"}`}>
                  <span className="text-lg text-gold" aria-hidden>{i.icon}</span>
                  {i.label}
                </Link>
              ))}
            </div>
            <button className="mt-4 w-full rounded-xl border border-line/15 py-3 text-sm text-cream/80" onClick={signOut}>Sign out</button>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line/10 bg-ink2/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Admin">
        <div className="grid grid-cols-5">
          {tabs.map((i) => (
            <Link key={i.href} href={i.href} className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${active(i.href) ? "text-royal" : "text-muted"}`}>
              <span className={`grid h-7 w-12 place-items-center rounded-full text-base ${active(i.href) ? "bg-royal/10 text-royal" : ""}`} aria-hidden>{i.icon}</span>
              {i.label}
            </Link>
          ))}
          <button className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${moreActive || open ? "text-royal" : "text-muted"}`} onClick={() => setOpen(true)}>
            <span className={`grid h-7 w-12 place-items-center rounded-full text-base ${moreActive ? "bg-royal/10" : ""}`} aria-hidden>⋯</span>
            More
          </button>
        </div>
      </nav>
    </>
  );
}
