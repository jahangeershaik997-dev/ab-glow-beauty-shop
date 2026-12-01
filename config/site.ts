/**
 * All business settings in one place. Edit and redeploy.
 */
export const site = {
  name: "AB Glow and Beauty Cream",
  shortName: "AB Glow",
  trademark: "AB Glow and Beauty Cream™",
  tagline: "Where glow meets true beauty.",
  description:
    "AB Glow and Beauty Cream™ — a trademarked Hyderabad skincare brand. Premium creams, 7 stores and same-day delivery across Hyderabad and Nizamabad.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://abglow.shop",
  instagram: "https://www.instagram.com/ab_glow_and_beauty",

  /**
   * UPI for "Pay by UPI" on the order page (free: money goes straight to this account; no gateway).
   * Payments are NOT verified automatically: staff check the UPI app and mark the order "Collected".
   * Override with NEXT_PUBLIC_UPI_ID / NEXT_PUBLIC_UPI_NAME in Vercel (e.g. a business UPI ID).
   */
  upi: {
    id: process.env.NEXT_PUBLIC_UPI_ID || "9000314625-2@ybl",
    name: process.env.NEXT_PUBLIC_UPI_NAME || "AB Glow and Beauty Cream",
  },

  /** Google review link for the "Ask for a review" message (Google Business Profile → Ask for reviews). Optional. */
  reviewUrl: process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL || "",

  /** WhatsApp number for orders, country code + number, no "+" or spaces. */
  /**
   * TESTING: all WhatsApp messages go to 90003 14625.
   * To go back to the original number, change both values to "916305927791"
   * (or set NEXT_PUBLIC_WHATSAPP_NUMBER / NEXT_PUBLIC_ORDER_WHATSAPP in Vercel).
   */
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919000314625",
  /** WhatsApp number that receives ORDERS (checkout "Order on WhatsApp", payment screenshots). */
  orderWhatsappNumber: process.env.NEXT_PUBLIC_ORDER_WHATSAPP || "919000314625",
  supportPhone: "6305927791",
  supportEmail: "hello@abglow.shop",

  currency: "INR",

  delivery: {
    /** Standard delivery fee in rupees. */
    fee: 60,
    /** Cold-pack / ice-pack fee in rupees. */
    coldPackFee: 20,
    /** Estimated delivery window, hours. */
    etaMinHours: 1,
    etaMaxHours: 3,
    /** Orders after this hour (24h, IST) are delivered next morning. */
    cutoffHour: 18,
    /** Max distance (km) from nearest branch when using coordinates. */
    maxDistanceKm: 25,
  },

  cod: {
    enabled: true,
    fee: 40,
  },

  coupon: {
    code: "ABWEB100",
    amount: 100,
    /** Minimum subtotal in rupees for the coupon to apply. */
    minSubtotal: 500,
  },

  revenueSplit: {
    /** Shares written to the Google Sheet for each order. */
    myShare: 0.3,
    ownerShare: 0.7,
  },

  leadPopup: {
    enabled: true,
    delayMs: 15000,
    scrollPercent: 0.5,
  },
} as const;

export type SiteConfig = typeof site;
