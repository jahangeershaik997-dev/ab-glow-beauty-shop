import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";

// Served from cache (refreshed every minute). Prices are re-checked on the server when the
// order is placed, so a customer never pays an outdated price.
export const revalidate = 60;

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return <CheckoutForm />;
}
