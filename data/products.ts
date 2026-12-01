/**
 * Product catalogue. Edit this file to add or change products.
 *
 * - `image`: put photos in /public/products/ and set e.g. "/products/glow-classic.jpg".
 *   Leave empty ("") to show the gold placeholder.
 * - `price`: number in rupees, or null for "TBA". Products with price null are hidden
 *   until `hidden` is set to false and a price is filled in.
 * - `status`: "available" | "coming-soon". Coming-soon products cannot be ordered.
 * - Copy rule: never use the words fairness, whitening, cure or guaranteed.
 */

export type Category = "creams" | "soaps" | "face-washes" | "combo-kits";

export type Product = {
  slug: string;
  name: string;
  category: Category;
  price: number | null;
  size: string;
  short: string;
  description: string;
  highlights: string[];
  image: string;
  status: "available" | "coming-soon" | "on-request" | "out-of-stock";
  badge?: string;
  hidden?: boolean;
};

export const categories: { id: Category; label: string }[] = [
  { id: "creams", label: "Creams" },
  { id: "soaps", label: "Soaps" },
  { id: "face-washes", label: "Face Washes" },
  { id: "combo-kits", label: "Combo Kits" },
];

/** Code defaults. The live catalogue comes from the Sheet when connected (see lib/store.ts). */
export const defaultProducts: Product[] = [
  {
    slug: "ab-special",
    name: "AB Special Cream",
    category: "creams",
    price: 499,
    size: "50 g",
    short: "Everyday cream for a brighter, more even-looking glow. Free Ayurvedic soap included.",
    description:
      "AB Special is our everyday glow essential: a nourishing night cream that helps skin look brighter and more even. Suited to dry skin. Comes with a free Ayurvedic soap.",
    highlights: ["Helps skin look brighter and more even", "Suits dry skin", "Free Ayurvedic soap included"],
    image: "/products/ab-special-cream.jpg",
    status: "available",
  },
  {
    slug: "ab-avocado",
    name: "AB Avocado Cream",
    category: "creams",
    price: 699,
    size: "50 g",
    short: "Avocado-enriched care for fresher, clearer-looking skin. Free Ayurvedic soap included.",
    description:
      "AB Avocado brings rich avocado nourishment to your night routine and helps dull-looking skin look fresher and clearer. Suited to oily skin. Comes with a free Ayurvedic soap.",
    highlights: ["Avocado nourishment", "Suits oily skin", "Free Ayurvedic soap included"],
    image: "/products/ab-avocado-cream.jpg",
    status: "available",
  },
  {
    slug: "golden-edition",
    name: "Golden Edition Cream",
    category: "creams",
    price: 999,
    size: "50 g",
    short: "Our best seller for a radiant, even-looking complexion. Free Ayurvedic soap included.",
    description:
      "Golden Edition is our best seller. A rich night cream that helps skin look more radiant and even-toned. Suited to oily skin. Comes with a free Ayurvedic soap.",
    highlights: ["Our best seller", "Helps skin look radiant and even-toned", "Free Ayurvedic soap included"],
    image: "/products/ab-golden-edition-cream.jpg",
    status: "available",
    badge: "Best seller",
  },
  {
    slug: "saffron",
    name: "Saffron Cream",
    category: "creams",
    price: 1499,
    size: "50 g",
    short: "Premium saffron care for a luminous, even-looking glow. Free Ayurvedic soap included.",
    description:
      "Saffron Cream is part of our premium collection. Saffron-enriched care that helps skin look luminous and even. Suits all skin types, including dry skin. Comes with a free Ayurvedic soap.",
    highlights: ["Premium collection", "Saffron-enriched", "Suits all skin types", "Free Ayurvedic soap included"],
    image: "/products/ab-saffron-cream.jpg",
    status: "available",
    badge: "Premium",
  },
  {
    slug: "ab-king",
    name: "AB King (Men)",
    category: "creams",
    price: null,
    size: "50 g",
    short: "Daily care for men, for a fresh-looking appearance.",
    description: "AB King is our premium daily cream for men. Suited to combination skin. Message us on WhatsApp for the price and availability.",
    highlights: ["Made for men", "Suits combination skin", "Fresh-looking daily care"],
    image: "/products/ab-king-cream.jpg",
    status: "on-request",
    badge: "Premium",
  },
  {
    slug: "ab-queen",
    name: "AB Queen (Women)",
    category: "creams",
    price: null,
    size: "50 g",
    short: "Premium daily care for women, for a radiant look.",
    description: "AB Queen is our premium daily cream for women. Suited to combination skin. Message us on WhatsApp for the price and availability.",
    highlights: ["Made for women", "Suits combination skin", "Radiant-looking daily care"],
    image: "/products/ab-queen-cream.jpg",
    status: "on-request",
    badge: "Premium",
  },
];

/** Products visible on the site (hidden or price TBA are excluded). */
export function visible(products: Product[]) {
  return products.filter((p) => !p.hidden && (p.price !== null || p.status === "on-request"));
}

export function findProduct(products: Product[], slug: string) {
  return visible(products).find((p) => p.slug === slug);
}

export function canOrder(p: Product) {
  return p.status === "available" && p.price !== null && !p.hidden;
}

/** Price text for display. */
export function priceLabel(p: Product) {
  if (p.status === "on-request") return "Ask for price";
  if (p.status === "out-of-stock" && p.price !== null) return `₹${p.price.toLocaleString("en-IN")}`;
  return p.price !== null ? `₹${p.price.toLocaleString("en-IN")}` : "TBA";
}
