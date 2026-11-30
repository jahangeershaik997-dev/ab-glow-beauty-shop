import { NextResponse } from "next/server";
import { razorpayEnabled } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ razorpay: razorpayEnabled() });
}
