"use client";
/* Thin wrappers. They no-op if GA4 / Meta Pixel are not configured. */

type Item = { slug: string; name: string; price: number; qty?: number };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const ga = (...a: unknown[]) => window.gtag?.(...a);
const fb = (...a: unknown[]) => window.fbq?.(...a);
const gaItems = (items: Item[]) =>
  items.map((i) => ({ item_id: i.slug, item_name: i.name, price: i.price, quantity: i.qty ?? 1 }));
const value = (items: Item[]) => items.reduce((s, i) => s + i.price * (i.qty ?? 1), 0);

export const track = {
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
  purchase(orderId: string, total: number, items: Item[]) {
    ga("event", "purchase", { transaction_id: orderId, currency: "INR", value: total, items: gaItems(items) });
    fb("track", "Purchase", { value: total, currency: "INR", content_ids: items.map((i) => i.slug), content_type: "product" });
  },
  lead() {
    ga("event", "generate_lead", { currency: "INR" });
    fb("track", "Lead");
  },
};
