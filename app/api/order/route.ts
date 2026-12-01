import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { validateCheckout, type CheckoutInput } from "@/lib/checkout-server";
import { makeOrderId, nextSeq, orderIdFor } from "@/lib/order";
import { callSheet, sheetConfig } from "@/lib/sheet";
import { verifySignature } from "@/lib/razorpay";
import { refreshCrm } from "@/lib/snapshot";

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

  let paymentLabel = body.payment === "cod" ? (v.fulfilment === "pickup" ? "Pay at pickup" : "COD") : body.payment === "whatsapp" ? "WhatsApp" : "Online (Razorpay)";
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

  // Orders without a pincode are numbered AB000000-NN until staff confirm the address.
  const idPin = /^\d{6}$/.test(v.pincode) ? v.pincode : "000000";
  let orderId = makeOrderId(idPin);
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
    pickupFee: v.priced.pickupFee,
    fulfilment: v.fulfilment,
    codFee: v.priced.codFee,
    discount: v.priced.discount,
    total: t,
    paymentType: paymentLabel,
    paymentId,
    paymentStatus,
    branch: branch ? branch.name : "To confirm",
    branchId: branch ? branch.id : "",
    // Method + human reason only. Coordinates from "Use my location" are never stored; a location the customer shares at checkout is saved only inside their address, as a map link.
    assignmentMethod: v.fulfilment === "pickup" ? "pickup" : a.status === "ok" ? a.method : "unassigned",
    assignmentNote: a.status === "ok" ? a.reason : "reason" in a ? `${a.message} ${a.reason}` : "",
    coupon: v.coupon || "",
    source: utm.utm_source || utm.referrer || "direct",
    utm: JSON.stringify(utm).slice(0, 500),
    latestUtm: JSON.stringify(body.latestUtm || {}).slice(0, 500),
    interestedArea: String(body.interestedArea || "").slice(0, 40),
    whatsappConsent: v.customer.whatsappConsent ? "Yes" : "No",
    orderUpdatesConsent: v.customer.whatsappConsent ? "Yes" : "No",
    marketingConsent: v.customer.marketingConsent ? "Yes" : "No",
    idempotencyKey: /^[A-Za-z0-9-]{16,64}$/.test(String(body.idempotencyKey || "")) ? String(body.idempotencyKey) : "",
    createdBy: "website",
    status: "New",
    // Basis: order total (items + delivery + cold pack + COD fee − discount).
    myShare: Math.round(t * site.revenueSplit.myShare),
    ownerShare: Math.round(t * site.revenueSplit.ownerShare),
  };

  let recorded = false;
  let recordError = "";
  let finalId = orderId;
  if (sheetConfig().url) {
    // Number the order AB<pincode>-NN. The Sheet refuses a duplicate ID (it checks under
    // its write lock), so if two orders for the same pincode race, the loser simply
    // retries with the next number.
    for (let attempt = 0; attempt < 10; attempt++) {
      // Small random pause before a retry so racing orders don't collide again.
      if (attempt) await new Promise((res) => setTimeout(res, 150 + Math.random() * 450));
      const list = await callSheet<{ orders: { orderId: string }[] }>("listOrders", {}, { timeoutMs: 15000 });
      if (!list.ok) {
        recordError = list.error;
        break;
      }
      orderId = orderIdFor(idPin, nextSeq(list.orders.map((o) => String(o.orderId)), idPin));
      finalId = orderId;
      const r = await callSheet<{ orderId: string; duplicate?: boolean }>("appendOrder", { order: { ...record, orderId } });
      if (r.ok) {
        recorded = true;
        if (r.duplicate) finalId = r.orderId; // retry of an order we already saved
        refreshCrm();
        break;
      }
      recordError = r.error;
      if (!/Duplicate orderId/i.test(r.error)) break;
    }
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
    orderId: finalId,
    branch: branch ? branch.name : null,
    branchPhone: branch ? branch.phones[0] : null,
    assignment: a.status === "ok" ? { label: a.label, reason: a.reason, distanceKm: a.distanceKm } : { status: a.status },
    priced: v.priced,
    coupon: v.coupon,
    phone: v.phone,
    paymentLabel,
  });
}
