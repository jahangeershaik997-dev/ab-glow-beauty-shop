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
  status: "available" | "coming-soon";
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
    slug: "glow-classic",
    name: "Glow Classic",
    category: "creams",
    price: 500,
    size: "50 g",
    short: "Our everyday cream for a soft, healthy-looking glow.",
    description:
      "Glow Classic is where most of our customers begin. A light, non-greasy cream made for daily use that helps skin look smooth, nourished and naturally radiant.",
    highlights: ["Light daily texture", "Non-greasy finish", "Made for Hyderabad weather"],
    image: "",
    status: "available",
  },
  {
    slug: "glow-plus",
    name: "Glow Plus",
    category: "creams",
    price: 1000,
    size: "50 g",
    short: "A richer formula for skin that wants extra care.",
    description:
      "Glow Plus steps up the nourishment with a richer feel. Ideal for evening use, it helps skin feel soft and look even and refreshed by morning.",
    highlights: ["Richer texture", "Ideal night routine", "Soft, even-looking skin"],
    image: "",
    status: "available",
    badge: "Popular",
  },
  {
    slug: "glow-gold",
    name: "Glow Gold",
    category: "creams",
    price: 1500,
    size: "50 g",
    short: "Our signature cream, loved by regular customers.",
    description:
      "Glow Gold is the AB Glow signature. A luxurious cream that melts into skin, leaving it looking luminous, supple and cared for.",
    highlights: ["Signature formula", "Luxurious melt-in feel", "Luminous finish"],
    image: "",
    status: "available",
    badge: "Signature",
  },
  {
    slug: "glow-platinum",
    name: "Glow Platinum",
    category: "creams",
    price: 2000,
    size: "50 g",
    short: "Premium care for a refined, polished glow.",
    description:
      "Glow Platinum is our premium blend for those who want the most from their routine. Deeply nourishing, beautifully textured and made for a refined, polished look.",
    highlights: ["Premium blend", "Deep nourishment", "Refined, polished look"],
    image: "",
    status: "available",
  },
  {
    slug: "glow-royale",
    name: "Glow Royale",
    category: "creams",
    price: 3000,
    size: "50 g",
    short: "New launch, coming soon.",
    description:
      "Glow Royale is the newest member of the AB Glow family. Our most indulgent cream yet. Launching soon at all our stores and online.",
    highlights: ["Our most indulgent cream", "Launching soon"],
    image: "",
    status: "coming-soon",
    badge: "New launch",
  },
  // ---- Placeholders: fill price + set hidden: false to show ----
  {
    slug: "glow-soap",
    name: "Glow Beauty Soap",
    category: "soaps",
    price: null,
    size: "100 g",
    short: "Gentle daily cleansing bar.",
    description: "A gentle cleansing bar to pair with your AB Glow cream.",
    highlights: ["Gentle cleanse"],
    image: "",
    status: "available",
    hidden: true,
  },
  {
    slug: "glow-face-wash",
    name: "Glow Face Wash",
    category: "face-washes",
    price: null,
    size: "100 ml",
    short: "Fresh, gentle face wash.",
    description: "A fresh, gentle face wash to start your Cleanse, Apply, Glow ritual.",
    highlights: ["Gentle, fresh cleanse"],
    image: "",
    status: "available",
    hidden: true,
  },
];

/** Products visible on the site (hidden or price TBA are excluded). */
export function visible(products: Product[]) {
  return products.filter((p) => !p.hidden && p.price !== null);
}

export function findProduct(products: Product[], slug: string) {
  return visible(products).find((p) => p.slug === slug);
}

export function canOrder(p: Product) {
  return p.status === "available" && p.price !== null && !p.hidden;
}
