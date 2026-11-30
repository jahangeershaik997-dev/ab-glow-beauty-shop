import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { validateCheckout, type CheckoutInput } from "@/lib/checkout-server";
import { makeOrderId } from "@/lib/order";
import { callSheet, sheetConfig } from "@/lib/sheet";
import { verifySignature } from "@/lib/razorpay";

/**
 * Records an order. The serving branch is always recomputed here; a branch id
 * sent by the browser is never trusted. Online payments need a verified signature.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | (CheckoutInput & { razorpay?: { order_id: string; payment_id: string; signature: string } })
    | null;
  if (!body) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const v = await validateCheckout(body);
  if ("error" in v) return NextResponse.json({ error: v.error, priceChanged: "priceChanged" in v || undefined }, { status: "priceChanged" in v ? 409 : 400 });

  let paymentLabel = body.payment === "cod" ? "COD" : body.payment === "whatsapp" ? "WhatsApp" : "Online (Razorpay)";
  let paymentId = "";
  let paymentStatus = "Unpaid";
  if (body.payment === "online") {
    const r = body.razorpay;
    if (!r || !verifySignature(r.order_id, r.payment_id, r.signature))
      return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
    paymentId = r.payment_id;
    paymentLabel = "Online (Razorpay, paid)";
    paymentStatus = "Paid online";
  }

  const orderId = makeOrderId();
  const now = new Date();
  const t = v.priced.total;
  const utm = body.utm || {};
  const a = v.assignment;
  const branch = v.branch;
  const record = {
    orderId,
    createdAt: now.toISOString(),
    dateTime: now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    customer: v.customer.name,
    phone: v.phone,
    area: v.customer.area,
    address: v.customer.address,
    landmark: v.customer.landmark,
    pincode: v.pincode,
    items: v.priced.lines.map((l) => `${l.name} ${l.size} x${l.qty}`).join(", "),
    itemsJson: JSON.stringify(v.priced.lines),
    subtotal: v.priced.subtotal,
    deliveryFee: v.priced.deliveryFee,
    coldPackFee: v.priced.coldPackFee,
    codFee: v.priced.codFee,
    discount: v.priced.discount,
    total: t,
    paymentType: paymentLabel,
    paymentId,
    paymentStatus,
    branch: branch ? branch.name : "To confirm",
    branchId: branch ? branch.id : "",
    // Method + human reason only. Customer coordinates are never stored.
    assignmentMethod: a.status === "ok" ? a.method : "unassigned",
    assignmentNote: a.status === "ok" ? a.reason : "reason" in a ? `${a.message} ${a.reason}` : "",
    coupon: v.coupon || "",
    source: utm.utm_source || utm.referrer || "direct",
    utm: JSON.stringify(utm).slice(0, 500),
    whatsappConsent: v.customer.whatsappConsent ? "Yes" : "No",
    status: "New",
    // Basis: order total (items + delivery + cold pack + COD fee − discount).
    myShare: Math.round(t * site.revenueSplit.myShare),
    ownerShare: Math.round(t * site.revenueSplit.ownerShare),
  };

  let recorded = false;
  let recordError = "";
  if (sheetConfig().url) {
    const r = await callSheet("appendOrder", { order: record });
    recorded = r.ok;
    if (!r.ok) recordError = r.error;
  } else {
    recordError = "Order storage is not connected.";
  }
  if (!recorded) console.error(`[order] ${orderId} not stored: ${recordError}`);

  // A paid or COD order that we failed to store must not look like a success.
  if (!recorded && body.payment !== "whatsapp") {
    return NextResponse.json(
      {
        error:
          body.payment === "online"
            ? `Your payment went through but we could not save the order. Please WhatsApp us with payment id ${paymentId}.`
            : "We could not save your order right now. Please try again or order on WhatsApp.",
        orderId,
      },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    recorded,
    orderId,
    branch: branch ? branch.name : null,
    branchPhone: branch ? branch.phones[0] : null,
    assignment: a.status === "ok" ? { label: a.label, reason: a.reason, distanceKm: a.distanceKm } : { status: a.status },
    priced: v.priced,
    coupon: v.coupon,
    phone: v.phone,
    paymentLabel,
  });
}
