"use client";
/**
 * Analytics wrappers (GA4 + Meta Pixel).
 * - Scripts load only after the visitor accepts analytics (see ConsentBanner) and only
 *   when the IDs are configured. Admin pages never load them.
 * - Never send names, phone numbers or addresses: only product ids, values and campaign tags.
 * - Purchases are sent only for orders the server actually saved (COD / pay at pickup /
 *   verified online), once per order id. WhatsApp orders are a "contact", not a purchase.
 */

type Item = { slug: string; name: string; price: number; qty?: number };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const ga = (...a: unknown[]) => window.gtag?.(...a);
const fb = (...a: unknown[]) => window.fbq?.(...a);
const gaItems = (items: Item[]) => items.map((i) => ({ item_id: i.slug, item_name: i.name, price: i.price, quantity: i.qty ?? 1 }));
const value = (items: Item[]) => items.reduce((s, i) => s + i.price * (i.qty ?? 1), 0);

const SENT_KEY = "ab_sent_purchases";
function alreadySent(orderId: string) {
  try {
    const sent: string[] = JSON.parse(localStorage.getItem(SENT_KEY) || "[]");
    if (sent.includes(orderId)) return true;
    localStorage.setItem(SENT_KEY, JSON.stringify([...sent, orderId].slice(-50)));
  } catch {
    /* storage blocked: still send once per page load */
  }
  return false;
}

export const track = {
  /** Visitor arrived from a campaign link (e.g. the villa banner QR). Tags only, no personal data. */
  campaignLanding(tags: Record<string, string>, path: string) {
    ga("event", "campaign_landing", {
      campaign_source: tags.utm_source,
      campaign_medium: tags.utm_medium,
      campaign_name: tags.utm_campaign,
      landing_path: path,
    });
  },
  viewItem(i: Item) {
    ga("event", "view_item", { currency: "INR", value: i.price, items: gaItems([i]) });
    fb("track", "ViewContent", { content_ids: [i.slug], content_type: "product", value: i.price, currency: "INR" });
  },
  addToCart(i: Item) {
    ga("event", "add_to_cart", { currency: "INR", value: value([i]), items: gaItems([i]) });
    fb("track", "AddToCart", { content_ids: [i.slug], content_type: "product", value: value([i]), currency: "INR" });
  },
  beginCheckout(items: Item[]) {
    ga("event", "begin_checkout", { currency: "INR", value: value(items), items: gaItems(items) });
    fb("track", "InitiateCheckout", { num_items: items.length, value: value(items), currency: "INR" });
  },
  selectPickup(pickupId: string) {
    ga("event", "select_pickup", { pickup_point: pickupId });
  },
  /** Saved, non-WhatsApp order. Deduplicated by order id (GA transaction_id + Meta eventID). */
  purchase(orderId: string, total: number, items: Item[], fulfilment: string) {
    if (alreadySent(orderId)) return;
    ga("event", "purchase", { transaction_id: orderId, currency: "INR", value: total, items: gaItems(items), fulfilment });
    fb("track", "Purchase", { value: total, currency: "INR", content_ids: items.map((i) => i.slug), content_type: "product" }, { eventID: orderId });
  },
  /** Customer chose "Order on WhatsApp": an intent, not a purchase. */
  whatsappOrder(total: number) {
    ga("event", "whatsapp_order_started", { currency: "INR", value: total });
    fb("track", "Contact");
  },
  lead(kind = "offer_signup") {
    ga("event", "generate_lead", { lead_type: kind });
    fb("track", "Lead");
  },
};
