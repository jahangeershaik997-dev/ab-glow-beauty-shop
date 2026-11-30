import type { Metadata } from "next";
import { CartView } from "@/components/CartView";

// Always render with the latest saved prices and fees.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default function CartPage() {
  return <CartView />;
}
