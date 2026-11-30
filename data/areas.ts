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
      "Kukatpally and KPHB are busy, fast-moving neighbourhoods, from early office commutes along the metro line to late evenings at JNTU and the KPHB phases. AB Glow creams are fresh products that need to stay cool, so here's exactly how you can get them in Kukatpally today.",
    sections: [
      {
        heading: "Why freshness matters for a cream",
        body:
          "Our creams are made in small batches and should not sit in a warm bag or car for long. We pack every order with an ice pack, and we ask you to keep the jar in the fridge once it's home. That is why we only promise delivery where we can reach you quickly.",
      },
      {
        heading: "Choosing your cream",
        body:
          "Glow Classic is a light daily cream and a good place to start. Glow Plus is richer and suits a night routine. Glow Gold is our signature. Glow Platinum is our premium blend. All come in 50 g jars. If you're unsure, message us and we'll help you choose. We never promise skin-colour changes or medical results.",
      },
      {
        heading: "A simple routine for busy days",
        body:
          "Cleanse with a gentle face wash, pat dry, then massage a pea-sized amount in upward strokes. Most customers use it at night, so it fits around office hours and college schedules. Do a patch test before first use.",
      },
      {
        heading: "Ordering from Kukatpally",
        body:
          "Enter your pincode at checkout. If we can confirm a serving store for your pincode, you'll see the delivery time and fees before you pay. If not, you can still send your order on WhatsApp and we'll confirm what's possible for your address.",
      },
    ],
  },
  { slug: "kphb", name: "KPHB", pincodes: ["500085"], published: false, intro: "", sections: [] },
  { slug: "miyapur", name: "Miyapur", pincodes: ["500049"], published: false, intro: "", sections: [] },
  { slug: "gachibowli", name: "Gachibowli", pincodes: ["500032"], published: false, intro: "", sections: [] },
  { slug: "kondapur", name: "Kondapur", pincodes: ["500084"], published: false, intro: "", sections: [] },
];
