import { NextResponse } from "next/server";
import { razorpayEnabled } from "@/lib/razorpay";
import { sheetConfig } from "@/lib/sheet";

export const dynamic = "force-dynamic";

/** Which checkout options can actually complete. COD/online need somewhere to store the order. */
export function GET() {
  const storage = !!sheetConfig().url;
  return NextResponse.json({ razorpay: razorpayEnabled() && storage, storage }, { headers: { "Cache-Control": "no-store" } });
}
