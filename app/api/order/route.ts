import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { validateCheckout, type CheckoutInput } from "@/lib/checkout-server";
import { makeOrderId } from "@/lib/order";
import { postToSheet } from "@/lib/sheet";
import { verifySignature } from "@/lib/razorpay";

/**
 * Records an order. For online payments it requires a verified Razorpay signature.
 * For COD / WhatsApp it records the order directly.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | (CheckoutInput & {
        razorpay?: { order_id: string; payment_id: string; signature: string };
      })
    | null;
  if (!body) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const v = await validateCheckout(body);
  if ("error" in v) return NextResponse.json({ error: v.error }, { status: 400 });

  let paymentLabel = body.payment === "cod" ? "COD" : body.payment === "whatsapp" ? "WhatsApp" : "Online (Razorpay)";
  let paymentId = "";
  if (body.payment === "online") {
    const r = body.razorpay;
    if (!r || !verifySignature(r.order_id, r.payment_id, r.signature))
      return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
    paymentId = r.payment_id;
    paymentLabel = "Online (Razorpay, paid)";
  }

  const orderId = makeOrderId();
  const now = new Date();
  const t = v.priced.total;
  const utm = body.utm || {};
  await postToSheet({
    type: "order",
    orderId,
    dateTime: now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    customer: body.customer.name.trim(),
    phone: v.phone,
    area: body.customer.area || "",
    address: body.customer.address.trim(),
    landmark: body.customer.landmark || "",
    pincode: body.customer.pincode,
    items: v.priced.lines.map((l) => `${l.name} ${l.size} x${l.qty}`).join(", "),
    subtotal: v.priced.subtotal,
    deliveryFee: v.priced.deliveryFee,
    coldPackFee: v.priced.coldPackFee,
    codFee: v.priced.codFee,
    discount: v.priced.discount,
    total: t,
    paymentType: paymentLabel,
    paymentId,
    branch: v.branch.name,
    coupon: v.coupon || "",
    source: utm.utm_source || utm.referrer || "direct",
    utm: JSON.stringify(utm),
    whatsappConsent: body.customer.whatsappConsent ? "Yes" : "No",
    status: "New",
    myShare: Math.round(t * site.revenueSplit.myShare),
    ownerShare: Math.round(t * site.revenueSplit.ownerShare),
  });

  return NextResponse.json({
    ok: true,
    orderId,
    branch: v.branch.name,
    branchPhone: v.branch.phones[0],
    priced: v.priced,
    coupon: v.coupon,
    phone: v.phone,
    paymentLabel,
  });
}
