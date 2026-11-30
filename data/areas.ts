/**
 * West Hyderabad area pages. DRAFTS: `published: false` keeps them noindex and out of the
 * sitemap. The page only says "same-day delivery" when every listed pincode has a serving
 * branch in Pincode coverage; otherwise it shows enquiry wording.
 * Pincodes are to be confirmed by the owner before publishing.
 */
export type AreaPage = {
  slug: string;
  name: string;
  pincodes: string[]; // TO CONFIRM
  published: boolean;
  intro: string;
  sections: { heading: string; body: string }[];
};

export const areaPages: AreaPage[] = [
  {
    slug: "kukatpally",
    name: "Kukatpally",
    pincodes: ["500072", "500085"],
    published: false,
    intro:
      "Kukatpally and KPHB move fast, from early metro commutes to late evenings around JNTU and the KPHB phases. AB Glow now plans a confirmed-order pickup point in Ramarao Nagar, Kukatpally, so you can order online and collect close to home.",
    sections: [
      {
        heading: "How pickup works",
        body:
          "1) Place your order online and choose pickup, or message us on WhatsApp at 90003 14625. 2) Wait for our confirmation that your order is ready before travelling. 3) Collect it with your order number. Pickup is 24/7 by prior confirmation only. The exact location is shared with you on confirmation.",
      },
      {
        heading: "Stored refrigerated",
        body:
          "Creams are stored refrigerated at the pickup point until you collect them. Once home, follow the storage instructions on the jar.",
      },
      {
        heading: "Choosing your cream",
        body:
          "For dry skin, try AB Special or Saffron Cream; for oily skin, Golden Edition or AB Avocado; for combination skin, AB King or AB Queen. Every cream comes with a free Ayurvedic soap. If you're unsure, message us and we'll help you choose. We never promise skin-colour changes or medical results. Do a patch test before first use.",
      },
      {
        heading: "Is the pickup point open now?",
        body:
          "Not yet. It opens only after our checks are complete. Until then you can register your interest on the pickup page and we'll let you know.",
      },
      {
        heading: "Can I walk in without an order?",
        body:
          "No. The pickup point is for confirmed orders only. Please always wait for our confirmation before visiting.",
      },
      {
        heading: "Do you deliver to Kukatpally?",
        body:
          "Enter your pincode at checkout. If a store can serve your pincode you'll see the delivery time and fees before ordering; otherwise choose pickup or send your order on WhatsApp and we'll confirm what's possible.",
      },
    ],
  },
  { slug: "kphb", name: "KPHB", pincodes: ["500085"], published: false, intro: "", sections: [] },
  { slug: "miyapur", name: "Miyapur", pincodes: ["500049"], published: false, intro: "", sections: [] },
  { slug: "gachibowli", name: "Gachibowli", pincodes: ["500032"], published: false, intro: "", sections: [] },
  { slug: "kondapur", name: "Kondapur", pincodes: ["500084"], published: false, intro: "", sections: [] },
];
