"use client";
/**
 * Analytics wrappers (GA4 + Meta Pixel). Rules:
 * - Nothing is sent unless the visitor accepted analytics (see ConsentBanner) AND the site is
 *   the production host (preview/test traffic is never tracked) AND the IDs are configured.
 *   Admin pages never include the analytics component.
 * - Never send names, phone numbers, addresses or enquiry messages; only product ids,
 *   values, page paths and campaign tags.
 * - Events fired before the scripts finish loading are queued, not lost.
 *
 * Conversion definitions (documented in docs/analytics.md):
 *   whatsapp_click     — a WhatsApp link was tapped (intent only)
 *   generate_lead      — an enquiry/sign-up form was SAVED by the server
 *   order_placed       — an order was SAVED by the server (COD / pay at pickup / WhatsApp order)
 *   purchase           — only for a server-verified ONLINE payment (Razorpay). COD and
 *                        pay-at-pickup are not "purchase" until money is collected in the CRM.
 */

type Item = { slug: string; name: string; price: number; qty?: number };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    __abQueue?: { ga?: unknown[]; fb?: unknown[] }[];
  }
}

export const CONSENT_KEY = "ab_analytics_consent";
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
/** Only this host is measured. Previews, localhost and other hosts are excluded. */
export const PRODUCTION_HOST = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_PRODUCTION_URL || "https://ab-glow-beauty-shop.vercel.app").host;
  } catch {
    return "ab-glow-beauty-shop.vercel.app";
  }
})();

export function consentState(): "granted" | "denied" | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export const isProductionHost = () =>
  typeof location !== "undefined" && location.host === PRODUCTION_HOST;

/** True when events may be sent at all (consent + production host + configured). */
export function trackingAllowed() {
  return !!(GA_ID || PIXEL_ID) && consentState() === "granted" && isProductionHost();
}

function send(ga: unknown[] | null, fb: unknown[] | null) {
  if (!trackingAllowed()) return;
  const gaReady = !GA_ID || typeof window.gtag === "function";
  const fbReady = !PIXEL_ID || typeof window.fbq === "function";
  if (gaReady && fbReady) {
    if (ga && GA_ID) window.gtag!(...ga);
    if (fb && PIXEL_ID) window.fbq!(...fb);
  } else {
    (window.__abQueue ||= []).push({ ga: ga || undefined, fb: fb || undefined });
  }
}

/** Called by the Analytics component once scripts are ready. */
export function flushQueue() {
  const q = window.__abQueue || [];
  window.__abQueue = [];
  for (const e of q) send(e.ga || null, e.fb || null);
}

/** Once per key per browser (stable identifiers only, never personal data). */
function once(key: string, store: Storage | null = null) {
  try {
    const s = store || localStorage;
    const sent: string[] = JSON.parse(s.getItem("ab_sent_events") || "[]");
    if (sent.includes(key)) return false;
    s.setItem("ab_sent_events", JSON.stringify([...sent, key].slice(-100)));
  } catch {
    /* storage blocked: allow */
  }
  return true;
}

const gaItems = (items: Item[]) => items.map((i) => ({ item_id: i.slug, item_name: i.name, price: i.price, quantity: i.qty ?? 1 }));
const value = (items: Item[]) => items.reduce((s, i) => s + i.price * (i.qty ?? 1), 0);

export const track = {
  campaignLanding(tags: Record<string, string>, path: string) {
    send(["event", "campaign_landing", { campaign_source: tags.utm_source, campaign_medium: tags.utm_medium, campaign_name: tags.utm_campaign, campaign_content: tags.utm_content, landing_path: path }], null);
  },
  viewItem(i: Item) {
    send(["event", "view_item", { currency: "INR", value: i.price, items: gaItems([i]) }], ["track", "ViewContent", { content_ids: [i.slug], content_type: "product", value: i.price, currency: "INR" }]);
  },
  addToCart(i: Item) {
    send(["event", "add_to_cart", { currency: "INR", value: value([i]), items: gaItems([i]) }], ["track", "AddToCart", { content_ids: [i.slug], content_type: "product", value: value([i]), currency: "INR" }]);
  },
  /** Once per browser session per cart contents (refresh doesn't repeat it). */
  beginCheckout(items: Item[]) {
    const sig = items.map((i) => `${i.slug}x${i.qty ?? 1}`).sort().join(",");
    let store: Storage | null = null;
    try {
      store = sessionStorage;
    } catch {
      /* ignore */
    }
    if (!once(`begin:${sig}`, store)) return;
    send(["event", "begin_checkout", { currency: "INR", value: value(items), items: gaItems(items) }], ["track", "InitiateCheckout", { num_items: items.length, value: value(items), currency: "INR" }]);
  },
  selectPickup(pickupId: string) {
    send(["event", "select_pickup", { pickup_point: pickupId }], null);
  },
  /** A WhatsApp link was tapped. `link` is a label like "pickup" or "footer"; never the number. */
  whatsappClick(link: string, path: string) {
    send(["event", "whatsapp_click", { link_type: link, page_path: path }], ["track", "Contact"]);
  },
  /** An enquiry/sign-up the server SAVED. */
  lead(kind = "offer_signup") {
    send(["event", "generate_lead", { lead_type: kind }], ["track", "Lead"]);
  },
  /** An order the server SAVED (not payment). Deduplicated by order id. */
  orderPlaced(orderId: string, total: number, items: Item[], fulfilment: string, payment: string) {
    if (!once(`order:${orderId}`)) return;
    send(["event", "order_placed", { order_id: orderId, currency: "INR", value: total, items: gaItems(items), fulfilment, payment_type: payment }], null);
  },
  /** ONLY for a server-verified online payment. Deduplicated by order id (GA transaction_id + Meta eventID). */
  purchase(orderId: string, total: number, items: Item[], fulfilment: string) {
    if (!once(`purchase:${orderId}`)) return;
    send(
      ["event", "purchase", { transaction_id: orderId, currency: "INR", value: total, items: gaItems(items), fulfilment }],
      ["track", "Purchase", { value: total, currency: "INR", content_ids: items.map((i) => i.slug), content_type: "product" }, { eventID: orderId }],
    );
  },
};
