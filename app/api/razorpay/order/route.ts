import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { razorpayEnabled } from "@/lib/razorpay";
import { validateCheckout, type CheckoutInput } from "@/lib/checkout-server";

export async function POST(req: Request) {
  if (!razorpayEnabled()) return NextResponse.json({ error: "Online payment unavailable" }, { status: 503 });
  const body = (await req.json().catch(() => null)) as CheckoutInput | null;
  if (!body) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const v = await validateCheckout({ ...body, payment: "online" });
  if ("error" in v) return NextResponse.json({ error: v.error, priceChanged: "priceChanged" in v || undefined }, { status: "priceChanged" in v ? 409 : 400 });
  if (!v.branch) return NextResponse.json({ error: "Delivery to this pincode needs confirmation first." }, { status: 400 });

  const rzp = new Razorpay({
    key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
  try {
    const order = await rzp.orders.create({
      amount: v.priced.total * 100,
      currency: "INR",
      receipt: `web_${Date.now()}`,
      notes: { phone: v.phone, branch: v.branch?.name || "" },
    });
    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      total: v.priced.total,
    });
  } catch {
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 502 });
  }
}
