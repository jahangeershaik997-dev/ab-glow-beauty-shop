"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { findProduct } from "@/data/products";
import { useStore } from "./StoreProvider";
import type { CartLine } from "@/lib/pricing";
import { getLS, setLS } from "@/lib/storage";
import { track } from "@/lib/analytics";

type Ctx = {
  lines: CartLine[];
  count: number;
  ready: boolean;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

const CartCtx = createContext<Ctx | null>(null);
const KEY = "ab_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const { products } = useStore();

  useEffect(() => {
    setLines(getLS<CartLine[]>(KEY, []).filter((l) => findProduct(products, l.slug)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) setLS(KEY, lines);
  }, [lines, ready]);

  const add = useCallback((slug: string, qty = 1) => {
    const p = findProduct(products, slug);
    if (!p || p.price === null || p.status !== "available") return;
    track.addToCart({ slug, name: p.name, price: p.price, qty });
    setLines((cur) => {
      const ex = cur.find((l) => l.slug === slug);
      if (ex) return cur.map((l) => (l.slug === slug ? { ...l, qty: Math.min(20, l.qty + qty) } : l));
      return [...cur, { slug, qty }];
    });
  }, [products]);

  const setQty = useCallback((slug: string, qty: number) => {
    setLines((cur) =>
      qty <= 0 ? cur.filter((l) => l.slug !== slug) : cur.map((l) => (l.slug === slug ? { ...l, qty: Math.min(20, qty) } : l)),
    );
  }, []);

  const remove = useCallback((slug: string) => setLines((c) => c.filter((l) => l.slug !== slug)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({ lines, count: lines.reduce((s, l) => s + l.qty, 0), ready, add, setQty, remove, clear }),
    [lines, ready, add, setQty, remove, clear],
  );
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
