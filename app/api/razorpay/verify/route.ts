import { NextResponse } from "next/server";
import { verifySignature } from "@/lib/razorpay";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };
  const ok = verifySignature(b.razorpay_order_id || "", b.razorpay_payment_id || "", b.razorpay_signature || "");
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
