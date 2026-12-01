"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Product } from "@/data/products";
import { useAdminApi } from "./AdminContext";
import { Badge, Card, inputCls, labelCls } from "./ui";

type Row = Omit<Product, "highlights" | "price"> & { highlights: string; price: string };

const toRow = (p: Product): Row => ({ ...p, highlights: p.highlights.join("\n"), price: p.price === null ? "" : String(p.price), badge: p.badge || "" });

export function ProductsEditor({ initial, rev: initialRev, seeded }: { initial: Product[]; rev: number; seeded: boolean }) {
  const api = useAdminApi();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initial.map(toRow));
  const [rev, setRev] = useState(initialRev);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const set = (i: number, patch: Partial<Row>) => {
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setDirty(true);
  };

  async function save() {
    setBusy(true);
    setMsg(null);
    const items = rows.map((r) => ({ ...r, price: r.price === "" ? null : Number(r.price), highlights: r.highlights.split("\n") }));
    const res = await api<{ rev: number }>("/api/admin/products", "PUT", { items, expectedRev: rev });
    setBusy(false);
    if (res.ok) {
      setRev(res.data.rev);
      setDirty(false);
      setMsg({ ok: true, text: "Saved to Google Sheet. The shop updates within a minute." });
      router.refresh();
    } else {
      setMsg({ ok: false, text: res.status === 409 ? `${res.error} Your edits are still on screen; copy them before reloading.` : res.error });
    }
  }

  return (
    <div className="space-y-3">
      {/* Products shown in the shop first; hidden ones at the bottom (edits keep the original order). */}
      {rows
        .map((p, i) => [p, i] as const)
        .sort((a, b) => Number(!!a[0].hidden) - Number(!!b[0].hidden))
        .map(([p, i], pos, arr) => {
        const isOpen = open === p.slug;
        const firstHidden = p.hidden && (pos === 0 || !arr[pos - 1][0].hidden);
        return (
          <div key={i}>
          {firstHidden && <p className="mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Hidden from the shop</p>}
          <Card>
            <button type="button" className="flex w-full items-center justify-between gap-2 text-left" onClick={() => setOpen(isOpen ? null : p.slug)} aria-expanded={isOpen}>
              <span>
                <span className="font-serif text-xl">{p.name || "New product"}</span>
                <span className="ml-2 text-sm text-muted">{p.status === "on-request" ? "Ask for price" : p.price ? `₹${p.price}` : "TBA"} · {p.size}</span>
              </span>
              <span className="flex shrink-0 gap-1">
                {p.hidden && <Badge>Hidden</Badge>}
                {p.status === "coming-soon" && <Badge tone="gold">Coming soon</Badge>}
                {p.status === "on-request" && <Badge tone="blue">Price on request</Badge>}
                {p.status === "out-of-stock" && <Badge tone="red">Out of stock</Badge>}
                {!p.hidden && <Badge tone="green">In shop</Badge>}
                {!p.image && <Badge tone="red">No photo</Badge>}
              </span>
            </button>
            {isOpen && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label><span className={labelCls}>Name</span><input className={inputCls} value={p.name} maxLength={60} onChange={(e) => set(i, { name: e.target.value })} /></label>
                <label><span className={labelCls}>Product id (URL)</span><input className={inputCls} value={p.slug} disabled={seeded && initial.some((x) => x.slug === p.slug)} onChange={(e) => set(i, { slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></label>
                <label><span className={labelCls}>Price (₹, empty = TBA)</span><input className={inputCls} inputMode="numeric" value={p.price} onChange={(e) => set(i, { price: e.target.value.replace(/\D/g, "") })} /></label>
                <label><span className={labelCls}>Size</span><input className={inputCls} value={p.size} maxLength={20} onChange={(e) => set(i, { size: e.target.value })} /></label>
                <label>
                  <span className={labelCls}>Category</span>
                  <select className={inputCls} value={p.category} onChange={(e) => set(i, { category: e.target.value as Row["category"] })}>
                    <option value="creams">Creams</option><option value="soaps">Soaps</option><option value="face-washes">Face Washes</option><option value="combo-kits">Combo Kits</option>
                  </select>
                </label>
                <label>
                  <span className={labelCls}>Availability</span>
                  <select className={inputCls} value={p.status} onChange={(e) => set(i, { status: e.target.value as Row["status"] })}>
                    <option value="available">Available to order</option><option value="coming-soon">Coming soon (cannot be ordered)</option><option value="on-request">Price on request (WhatsApp only)</option><option value="out-of-stock">Out of stock (shown, cannot be ordered)</option>
                  </select>
                </label>
                <label><span className={labelCls}>Badge (optional)</span><input className={inputCls} value={p.badge} maxLength={24} onChange={(e) => set(i, { badge: e.target.value })} /></label>
                <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" className="h-4 w-4 accent-gold" checked={!!p.hidden} onChange={(e) => set(i, { hidden: e.target.checked })} /> Hide from the shop</label>
                <label className="sm:col-span-2"><span className={labelCls}>Short line</span><input className={inputCls} value={p.short} maxLength={160} onChange={(e) => set(i, { short: e.target.value })} /></label>
                <label className="sm:col-span-2"><span className={labelCls}>Description</span><textarea className={inputCls} rows={4} maxLength={1200} value={p.description} onChange={(e) => set(i, { description: e.target.value })} /></label>
                <label className="sm:col-span-2"><span className={labelCls}>Highlights (one per line, max 6)</span><textarea className={inputCls} rows={3} value={p.highlights} onChange={(e) => set(i, { highlights: e.target.value })} /></label>
                <label className="sm:col-span-2">
                  <span className={labelCls}>Image: /products/file.jpg (uploaded to the repo) or a direct https:// image link</span>
                  <input className={inputCls} value={p.image} maxLength={500} onChange={(e) => set(i, { image: e.target.value.trim() })} placeholder="/products/ab-special-cream.jpg or https://…" />
                  <span className="mt-1 block text-xs text-muted">Links are checked on save: they must load and return an image.</span>
                </label>
                {p.image && /^https:\/\/|^\/products\//.test(p.image) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" className="h-24 w-24 rounded-lg border border-line/10 object-cover" />
                )}
              </div>
            )}
          </Card>
          </div>
        );
      })}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line/10 bg-ink/95 px-4 py-3 backdrop-blur">
        <button className="btn-gold-sm" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save products"}</button>
        <button
          type="button"
          className="rounded-full border border-line/15 px-4 py-2 text-sm"
          onClick={() => {
            const slug = `new-product-${rows.length + 1}`;
            setRows((r) => [...r, { slug, name: "", category: "creams", price: "", size: "50 g", short: "", description: "", highlights: "", image: "", status: "available", badge: "", hidden: true }]);
            setOpen(slug);
            setDirty(true);
          }}
        >
          Add product
        </button>
        {dirty && !busy && <span className="text-xs text-gold">Unsaved changes</span>}
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>}
      </div>
      <p className="text-xs text-muted">Products are never deleted, so old orders keep their history. Hide a product to remove it from the shop.</p>
    </div>
  );
}
