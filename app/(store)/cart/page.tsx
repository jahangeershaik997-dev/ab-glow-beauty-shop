import type { Metadata } from "next";
import { CartView } from "@/components/CartView";

// Served from cache (refreshed every minute). Prices are re-checked on the server when the
// order is placed, so a customer never pays an outdated price.
export const revalidate = 60;

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default function CartPage() {
  return <CartView />;
}
