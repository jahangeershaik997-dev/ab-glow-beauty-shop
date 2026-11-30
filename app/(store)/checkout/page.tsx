import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";

// Always render with the latest saved prices and fees.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return <CheckoutForm />;
}
