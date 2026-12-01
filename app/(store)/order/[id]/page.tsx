import type { Metadata } from "next";
import { OrderConfirmation } from "@/components/OrderConfirmation";

// The page has no server data (details come from the browser), so it is cached per ID.
export const revalidate = 3600;
export function generateStaticParams() {
  return [];
}

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderConfirmation id={decodeURIComponent(id)} />;
}
