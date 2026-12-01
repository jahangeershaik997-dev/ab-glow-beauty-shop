"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { site } from "@/config/site";
import { deliveryEta } from "@/lib/delivery";
import { inr, isValidIndianPhone, normalizePhone } from "@/lib/format";
import { priceCart, type Fulfilment, type PaymentType } from "@/lib/pricing";
import { PICKUP_WAIT_NOTE, pickupDirections } from "@/data/pickup-points";
import { whatsappOrderText, waLink, makeOrderId, type Customer } from "@/lib/order";
import { getInterestedArea, getLatestUtm, getLS, getUtm, setLS } from "@/lib/storage";
import { track } from "@/lib/analytics";
import { useCart } from "./CartProvider";
import { useStore } from "./StoreProvider";
import { DeliveryCheck, type DeliveryState } from "./DeliveryCheck";
import { Row } from "./CartView";

declare global {
  interface Window {
    Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

const USED_KEY = "ab_coupon_used";

function loadRazorpay() {
  return new Promise<boolean>((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

export function CheckoutForm() {
  const router = useRouter();
  const { lines, ready, clear } = useCart();
  const store = useStore();
  const [rzpOn, setRzpOn] = useState<boolean | null>(null);
  const [storageOn, setStorageOn] = useState(true);
  const [payment, setPayment] = useState<PaymentType>("online");
  const [f, setF] = useState({ name: "", phone: "", address: "", landmark: "", area: "" });
  // Both unticked by default: consent must be an affirmative choice (DPDP Act).
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryState>({ pincode: "", mode: "pincode", result: null, coords: null });
  // Pickup is offered only when at least one pickup point is approved and active.
  // Already filtered to operational points (and sanitised) on the server; the API re-checks.
  const publicPickups = store.pickupPoints.filter((p) => p.status === "ready");
  const [fulfilment, setFulfilment] = useState<Fulfilment>("delivery");
  const [pickupId, setPickupId] = useState(publicPickups[0]?.id || "");
  const isPickup = fulfilment === "pickup" && publicPickups.length > 0;
  const pickup = isPickup ? publicPickups.find((p) => p.id === pickupId) || null : null;
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [serverErr, setServerErr] = useState("");
  const began = useRef(false);

  useEffect(() => {
    fetch("/api/config").then((r) => r.json()).then((j) => {
      setRzpOn(!!j.razorpay);
      setStorageOn(!!j.storage);
      if (!j.razorpay) setPayment(j.storage && store.settings.codEnabled ? "cod" : "whatsapp");
    }).catch(() => { setRzpOn(false); setPayment("whatsapp"); });
    const saved = getLS<{ name: string; phone: string; address: string; landmark: string; area: string } | null>("ab_customer", null);
    if (saved) setF(saved);
  }, []);

  const priced = useMemo(
    () => priceCart(store, lines, { payment, coupon, fulfilment: isPickup ? "pickup" : "delivery", pickup }),
    [store, lines, payment, coupon, isPickup, pickup],
  );
  const assigned = !isPickup && delivery.result?.status === "ok" ? delivery.result : null;
  // No pincode yet (only number + location): we confirm delivery on WhatsApp.
  const noPin = !isPickup && !/^\d{6}$/.test(delivery.pincode || "");
  const needsContact = !isPickup && (noPin || delivery.result?.status === "contact" || delivery.result?.status === "out_of_range");
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsMsg, setGpsMsg] = useState("");
  const shareLocation = () => {
    if (!("geolocation" in navigator)) return setGpsMsg("Location is not available on this device. Send it on WhatsApp instead.");
    setGpsMsg("Getting your location…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGps({ lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)) });
        setGpsMsg("");
      },
      () => setGpsMsg("Couldn't get your location. Allow location access, or send it on WhatsApp after ordering."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  useEffect(() => {
    if (isPickup && payment === "online") setPayment("cod");
  }, [isPickup, payment]);
  // Without a confirmed serving branch, only WhatsApp ordering is offered.
  useEffect(() => {
    if (needsContact && payment !== "whatsapp") setPayment("whatsapp");
  }, [needsContact, payment]);

  useEffect(() => {
    if (ready && priced.lines.length && !began.current) {
      began.current = true;
      track.beginCheckout(priced.lines.map((l) => ({ slug: l.slug, name: l.name, price: l.price, qty: l.qty })));
    }
  }, [ready, priced.lines]);

  const eta = deliveryEta(store.settings);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((s) => ({ ...s, [k]: k === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value }));

  async function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const used = getLS<string[]>(USED_KEY, []);
    if (isValidIndianPhone(f.phone) && used.includes(normalizePhone(f.phone))) {
      setCoupon(null);
      return setCouponMsg("This coupon has already been used on this number.");
    }
    try {
      const r = await fetch("/api/coupon", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, phone: f.phone }) });
      const j = await r.json();
      if (j.ok && priceCart(store, lines, { payment, coupon: code, fulfilment: isPickup ? "pickup" : "delivery", pickup }).discount === 0) {
        setCoupon(null);
        return setCouponMsg(`Add items worth ${inr(site.coupon.minSubtotal)} or more to use this coupon.`);
      }
      setCoupon(j.ok ? code : null);
      setCouponMsg(j.message);
    } catch {
      setCouponMsg("Could not check the coupon. Please try again.");
    }
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!isValidIndianPhone(f.phone)) e.phone = "Enter a valid 10-digit mobile number starting with 6–9.";
    if (isPickup) {
      if (!pickup) e.pickup = "Choose a pickup point.";
    }
    if (isPickup || noPin) {
      /* pincode optional: no pincode means we confirm on WhatsApp */
    } else if (delivery.result?.status === "unsupported") e.pincode = "Not delivering here yet.";
    else if (delivery.result?.status !== "ok" && payment !== "whatsapp") e.pincode = "Please contact us to confirm delivery to this pincode.";
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`f-${Object.keys(e)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  }

  /**
   * One key per checkout attempt, reused if the same order is submitted again
   * (double tap, network retry), so the server never saves it twice.
   */
  function attemptKey(cart: typeof lines, pin: string, pay: string, phone: string) {
    const sig = JSON.stringify([cart, pin, pay, phone]);
    try {
      const saved = JSON.parse(sessionStorage.getItem("ab_attempt") || "null");
      if (saved && saved.sig === sig) return saved.key as string;
      const key = crypto.randomUUID();
      sessionStorage.setItem("ab_attempt", JSON.stringify({ sig, key }));
      return key;
    } catch {
      return crypto.randomUUID();
    }
  }

  function finish(data: { orderId: string; total: number; branch: string; branchPhone?: string; payment: string; waLink?: string; recorded?: boolean; fulfilment?: string }) {
    const phone = normalizePhone(f.phone);
    if (coupon) setLS(USED_KEY, Array.from(new Set([...getLS<string[]>(USED_KEY, []), phone])));
    // order_placed: only for an order the server SAVED. purchase: only for a verified online payment.
    // A WhatsApp hand-off or a failed save is never a purchase.
    const items = priced.lines.map((l) => ({ slug: l.slug, name: l.name, price: l.price, qty: l.qty }));
    if (data.recorded) track.orderPlaced(data.orderId, data.total, items, data.fulfilment || "delivery", data.payment);
    if (data.recorded && data.payment === "Paid online") track.purchase(data.orderId, data.total, items, data.fulfilment || "delivery");
    setLS("ab_last_order", { ...data, items: priced.lines, priced, eta: isPickup ? PICKUP_WAIT_NOTE : eta.label, at: Date.now() });
    try {
      sessionStorage.removeItem("ab_attempt");
    } catch {
      /* ignore */
    }
    clear();
    router.push(`/order/${encodeURIComponent(data.orderId)}`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerErr("");
    if (!validate()) return;
    setLS("ab_customer", f);
    const customer: Customer = {
      name: f.name.trim(),
      phone: normalizePhone(f.phone),
      address: [f.address.trim(), gps ? `Location: https://maps.google.com/?q=${gps.lat},${gps.lng}` : ""].filter(Boolean).join("\n"),
      landmark: f.landmark.trim(),
      area: f.area.trim(),
      pincode: isPickup ? pickup!.pincode : noPin ? "" : delivery.pincode,
      whatsappConsent: consent,
      marketingConsent: marketing,
    };
    const base = {
      cart: lines,
      customer,
      coupon,
      assignMode: delivery.mode,
      coords: delivery.mode === "location" ? delivery.coords : null,
      branchId: assigned?.branch.id,
      utm: getUtm(),
      latestUtm: getLatestUtm(),
      interestedArea: getInterestedArea(),
      fulfilment: isPickup ? "pickup" : "delivery",
      pickupPointId: pickup?.id,
      expectedTotal: priced.total,
      idempotencyKey: attemptKey(lines, isPickup ? `pickup:${pickup?.id}` : delivery.pincode, payment, customer.phone),
    };
    const branchName = pickup ? pickup.publicName : assigned ? assigned.branch.name : "To confirm";
    setBusy(true);
    // Open the WhatsApp tab synchronously so popup blockers allow it.
    const waWin = payment === "whatsapp" ? window.open("about:blank", "_blank") : null;
    try {
      if (payment === "whatsapp") {
        // Record the order (best effort), then open WhatsApp prefilled.
        let orderId = makeOrderId(delivery.pincode);
        let branchLabel = branchName;
        let priceChanged = "";
        let saved = false;
        try {
          const r = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, payment }) });
          const j = await r.json();
          if (j.ok) {
            saved = !!j.recorded;
            orderId = j.orderId;
            branchLabel = j.branch || "To confirm";
          } else if (j.priceChanged) priceChanged = j.error;
        } catch { /* still allow WhatsApp ordering if our server is unreachable */ }
        if (priceChanged) throw new Error(priceChanged);
        const text = whatsappOrderText({ orderId, customer, priced, branchName: isPickup ? `Collect from ${branchLabel}` : branchLabel, payment: "To confirm on WhatsApp", coupon });
        const link = waLink(text);
        if (waWin) waWin.location.href = link;
        track.whatsappClick("checkout_order", location.pathname);
        finish({ orderId, total: priced.total, branch: branchLabel, payment: "WhatsApp", waLink: link, fulfilment: base.fulfilment, recorded: saved });
        return;
      }
      if (payment === "cod") {
        const r = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, payment }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not place order.");
        finish({ orderId: j.orderId, total: j.priced.total, branch: j.branch, branchPhone: j.branchPhone, payment: isPickup ? "Pay at pickup" : "Cash on delivery", recorded: !!j.recorded, fulfilment: base.fulfilment });
        return;
      }
      // Online (Razorpay). The final /api/order call is after payment, so it must not
      // re-check the shown total (the amount was already fixed by /api/razorpay/order).
      const r = await fetch("/api/razorpay/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, payment }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not start payment.");
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Payment window could not load. Please check your connection.");
      const rzp = new window.Razorpay({
        key: j.keyId,
        amount: j.amount,
        currency: "INR",
        name: site.trademark,
        description: "Order payment",
        order_id: j.orderId,
        prefill: { name: customer.name, contact: "+91" + customer.phone },
        theme: { color: "#D4AF61" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const o = await fetch("/api/order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...base,
                expectedTotal: undefined,
                payment,
                razorpay: { order_id: resp.razorpay_order_id, payment_id: resp.razorpay_payment_id, signature: resp.razorpay_signature },
              }),
            });
            const oj = await o.json();
            if (!o.ok) throw new Error(oj.error);
            finish({ orderId: oj.orderId, total: oj.priced.total, branch: oj.branch, branchPhone: oj.branchPhone, payment: "Paid online", recorded: !!oj.recorded, fulfilment: base.fulfilment });
          } catch {
            setBusy(false);
            setServerErr(`Payment received but we could not confirm the order. Please WhatsApp us with payment id ${resp.razorpay_payment_id}.`);
          }
        },
      });
      rzp.on("payment.failed", () => {
        setBusy(false);
        setServerErr("Payment failed. You can try again or choose another payment option.");
      });
      rzp.open();
    } catch (err) {
      waWin?.close();
      if (err instanceof Error && /Prices or fees were updated/.test(err.message)) {
        // Reload so the page shows the server's current prices.
        setServerErr(err.message + " Refreshing…");
        setTimeout(() => router.refresh(), 1500);
        setBusy(false);
        return;
      }
      setBusy(false);
      setServerErr(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (!ready) return <div className="container-x min-h-[60vh] py-16" />;
  if (!priced.lines.length)
    return (
      <section className="container-x py-20 text-center">
        <h1 className="h2">Your cart is empty</h1>
        <Link href="/shop" className="btn-gold mt-8">Shop now</Link>
      </section>
    );

  const ctaLabel = busy
    ? "Please wait…"
    : payment === "online" ? `Pay ${inr(priced.total)}` : payment === "cod" ? `${isPickup ? "Reserve for pickup" : "Place order"} · ${inr(priced.total)}` : "Order on WhatsApp";

  return (
    <form onSubmit={submit} noValidate className="container-x grid gap-10 py-10 md:grid-cols-[1fr_380px] md:py-16">
      <div>
        <h1 className="h2">Checkout</h1>

        {publicPickups.length > 0 && (
          <fieldset className="mt-8">
            <legend className="eyebrow">How would you like to receive it?</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(["delivery", "pickup"] as const).map((v) => (
                <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${fulfilment === v ? "border-gold bg-gold/5" : "border-line/15"}`}>
                  <input
                    type="radio"
                    name="fulfilment"
                    className="h-4 w-4 accent-gold"
                    checked={fulfilment === v}
                    onChange={() => {
                      setFulfilment(v);
                      if (v === "pickup" && pickupId) track.selectPickup(pickupId);
                    }}
                  />
                  <span>
                    <span className="block font-medium text-cream">{v === "delivery" ? "Delivery" : "Collect from pickup point"}</span>
                    <span className="block text-xs text-muted">{v === "delivery" ? "Same-day where we deliver" : "Collect after we confirm it's ready"}</span>
                  </span>
                </label>
              ))}
            </div>
            {isPickup && (
              <div id="f-pickup" className="mt-4 space-y-3">
                {publicPickups.length > 1 && (
                  <select className="field" value={pickupId} onChange={(e) => { setPickupId(e.target.value); track.selectPickup(e.target.value); }}>
                    {publicPickups.map((p) => <option key={p.id} value={p.id}>{p.publicName}{p.area ? ` · ${p.area}` : ""}</option>)}
                  </select>
                )}
                {pickup && (
                  <div className="rounded-xl border border-gold/30 p-4 text-sm text-cream/85">
                    <p className="font-serif text-xl text-cream">{pickup.publicName}</p>
                    {pickup.area && <p className="text-muted">{pickup.area}</p>}
                    {pickup.addressApproved && pickup.address ? <p className="mt-2">{pickup.address}</p> : <p className="mt-2 text-muted">Exact location is shared on WhatsApp once your order is confirmed.</p>}
                    <p className="mt-2"><span className="text-muted">Pickup hours:</span> {pickup.hours}</p>
                    <p className="mt-1"><span className="text-muted">Contact:</span> <a className="text-gold" href={`tel:+91${pickup.phone}`}>+91 {pickup.phone}</a></p>
                    <p className="mt-1">{pickup.instructions}</p>
                    {pickup.access === "confirmed-orders-only" && <p className="mt-1 text-muted">Collection of confirmed orders only (no walk-in shopping).</p>}
                    {pickupDirections(pickup) && <a className="mt-2 inline-block text-gold underline" href={pickupDirections(pickup)!} target="_blank" rel="noopener">Directions</a>}
                    <p className="mt-3 font-medium text-gold">{PICKUP_WAIT_NOTE}</p>
                  </div>
                )}
                {errors.pickup && <p className="text-sm text-red-300">{errors.pickup}</p>}
              </div>
            )}
          </fieldset>
        )}

        <fieldset className="mt-8">
          <legend className="eyebrow">{isPickup ? "Your details" : "Delivery details"}</legend>
          <div className="mt-4 grid gap-4">
            <Field id="phone" label="Mobile number (WhatsApp) *" error={errors.phone}>
              <div className="flex rounded-lg border border-line/15 bg-ink2 focus-within:border-gold">
                <span className="grid place-items-center pl-4 text-muted">+91</span>
                <input id="f-phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} className="w-full bg-transparent px-3 py-3.5 text-base text-cream outline-none" value={f.phone} onChange={set("phone")} />
              </div>
            </Field>
            <Field id="name" label="Your name (optional)" error={errors.name}>
              <input id="f-name" className="field" autoComplete="name" value={f.name} onChange={set("name")} />
            </Field>
            {!isPickup && (<>
            <div className="rounded-xl border border-gold/40 bg-gold/5 p-4">
              <p className="text-sm font-medium text-cream">Delivery location</p>
              {gps ? (
                <p className="mt-2 text-sm text-emerald-700">✓ Location added. <a className="underline" href={`https://maps.google.com/?q=${gps.lat},${gps.lng}`} target="_blank" rel="noopener">Check on map</a> · <button type="button" className="underline" onClick={() => setGps(null)}>Remove</button></p>
              ) : (
                <button type="button" className="btn-gold mt-3 w-full" onClick={shareLocation}>📍 Share my current location</button>
              )}
              {gpsMsg && <p className="mt-2 text-sm text-muted">{gpsMsg}</p>}
              <p className="mt-2 text-xs text-muted">Or skip this and send your location on WhatsApp after ordering. We confirm the address and delivery time with you.</p>
            </div>
            <details className="rounded-xl border border-line/10 p-4" open={!!(f.address || delivery.pincode)}>
              <summary className="cursor-pointer text-sm text-cream/85">Add address or pincode (optional)</summary>
              <div className="mt-3 grid gap-4">
                <Field id="address" label="House no., street, area" error={errors.address}>
                  <textarea id="f-address" rows={2} className="field" autoComplete="street-address" value={f.address} onChange={set("address")} />
                </Field>
                <div id="f-pincode">
                  <span className="text-sm text-cream/80">Pincode (shows delivery time and fees)</span>
                  <DeliveryCheck compact onChange={setDelivery} />
                  {errors.pincode && <p className="mt-1.5 text-sm text-red-700">{errors.pincode}</p>}
                </div>
              </div>
            </details>
            </>)}
          </div>
        </fieldset>

        <fieldset className="mt-10">
          <legend className="eyebrow">Payment</legend>
          <div className="mt-4 grid gap-3">
            {rzpOn && !needsContact && !isPickup && <PayOption v="online" cur={payment} set={setPayment} t="Pay online" d="UPI, cards, net banking via Razorpay" />}
            {isPickup
              ? storageOn && <PayOption v="cod" cur={payment} set={setPayment} t="Pay at pickup" d="Cash or UPI when you collect" />
              : store.settings.codEnabled && storageOn && !needsContact && <PayOption v="cod" cur={payment} set={setPayment} t="Cash on delivery" d={`${inr(store.settings.codFee)} extra handling fee`} />}
            <PayOption v="whatsapp" cur={payment} set={setPayment} t="Order on WhatsApp" d="We confirm your order and payment on WhatsApp" />
          </div>
        </fieldset>

        <label className="mt-8 flex items-start gap-3 text-sm text-cream/80">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-gold" />
          Send me updates about this order on WhatsApp.
        </label>
        <label className="mt-3 flex items-start gap-3 text-sm text-cream/80">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-1 h-4 w-4 accent-gold" />
          Also send me offers and new launches on WhatsApp (optional).
        </label>
        <p className="mt-2 text-xs text-muted">
          You can opt out anytime by replying STOP. See our <Link href="/privacy" className="underline">Privacy Policy</Link>.
        </p>
      </div>

      <aside className="h-fit rounded-xl border border-line/10 bg-ink2 p-6 md:sticky md:top-24">
        <h2 className="font-serif text-2xl">Your order</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {priced.lines.map((l) => (
            <li key={l.slug} className="flex justify-between gap-3 text-cream/85">
              <span>{l.name} <span className="text-muted">× {l.qty}</span></span>
              <span className="tabular-nums">{inr(l.total)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex gap-2">
          <input aria-label="Coupon code" className="field py-2.5 uppercase" placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
          <button type="button" onClick={applyCoupon} className="btn-outline min-h-0 px-4 text-sm">Apply</button>
        </div>
        {couponMsg && <p className={`mt-2 text-xs ${coupon ? "text-gold" : "text-red-300"}`}>{couponMsg}</p>}
        <dl className="mt-5 space-y-2.5 border-t border-line/10 pt-4 text-sm">
          <Row k="Subtotal" v={inr(priced.subtotal)} />
          {isPickup ? <Row k="Pickup charge" v={inr(priced.pickupFee)} /> : <Row k="Same-day delivery" v={inr(priced.deliveryFee)} />}
          {(!isPickup || priced.coldPackFee > 0) && <Row k="Cold pack" v={inr(priced.coldPackFee)} />}
          {priced.codFee > 0 && <Row k="COD fee" v={inr(priced.codFee)} />}
          {priced.discount > 0 && <Row k={`Coupon ${coupon}`} v={`−${inr(priced.discount)}`} />}
          <div className="border-t border-line/10 pt-3"><Row k="Total" v={inr(priced.total)} bold /></div>
        </dl>
        <div className="mt-5 rounded-lg border border-gold/30 p-3 text-xs leading-relaxed text-cream/80">
          {isPickup ? (
            <>
              <p className="font-medium text-gold">{PICKUP_WAIT_NOTE}</p>
              <p className="mt-1">We&apos;ll confirm on WhatsApp when your order is packed and ready. Please refrigerate it once home.</p>
            </>
          ) : (
            <>
              <p className="font-medium text-gold">{needsContact ? "Delivery to be confirmed on WhatsApp" : eta.label}</p>
              {assigned && <p className="mt-1">{assigned.label}: {assigned.branch.name}</p>}
              <p className="mt-1">Packed with an ice pack. Please refrigerate on arrival.</p>
            </>
          )}
        </div>
        {serverErr && <p className="mt-4 text-sm text-red-300" role="alert">{serverErr}</p>}
        <button className="btn-gold mt-6 hidden w-full md:flex" disabled={busy || rzpOn === null}>{ctaLabel}</button>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line/10 bg-ink/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <button className="btn-gold w-full" disabled={busy || rzpOn === null}>{ctaLabel}</button>
      </div>
    </form>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <label htmlFor={`f-${id}`} className="block">
      <span className="text-sm text-cream/80">{label}</span>
      <div className="mt-1.5">{children}</div>
      {error && <p className="mt-1.5 text-sm text-red-300">{error}</p>}
    </label>
  );
}

function PayOption({ v, cur, set, t, d }: { v: PaymentType; cur: PaymentType; set: (v: PaymentType) => void; t: string; d: string }) {
  const on = v === cur;
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${on ? "border-gold bg-gold/5" : "border-line/15"}`}>
      <input type="radio" name="payment" checked={on} onChange={() => set(v)} className="h-4 w-4 accent-gold" />
      <span>
        <span className="block font-medium text-cream">{t}</span>
        <span className="block text-xs text-muted">{d}</span>
      </span>
    </label>
  );
}
