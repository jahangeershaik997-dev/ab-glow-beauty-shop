/**
 * Store branches. Fill in lat/lng and mapsUrl (TODO) to enable
 * nearest-branch-by-distance and the Google Maps button.
 */
export type Branch = {
  id: string;
  name: string;
  isHeadOffice?: boolean;
  phones: string[];
  address: string;
  city: "Hyderabad" | "Nizamabad";
  /** Latitude/longitude of the store entrance. null until a verified pin is supplied. */
  lat: number | null;
  lng: number | null;
  /**
   * true only after the owner has confirmed lat/lng against the real store pin.
   * Unverified coordinates are never used to pick a branch.
   */
  coordsVerified: boolean;
  /** Google Maps share link for the store. */
  mapsUrl: string;
  /** Hidden branches are not shown or assigned. */
  active: boolean;
};

/** Code defaults. The live list comes from the Sheet when connected (see lib/store.ts). */
export const defaultBranches: Branch[] = [
  {
    id: "barkas",
    name: "Barkas",
    isHeadOffice: true,
    phones: ["6305927791", "9703029504"],
    address: "1st Floor, Bin Aifaan Medical Hall, Opp. Get Fit Gym, #18-11-2/1/B, Barkas, Chandrayangutta, Hyderabad, Telangana – 500005",
    city: "Hyderabad",
    lat: null, // TODO
    lng: null, // TODO
    coordsVerified: false,
    mapsUrl: "", // TODO
    active: true,
  },
  {
    id: "moinbagh",
    name: "Moinbagh",
    phones: ["6301920952", "9014439950"],
    address: "Address TBA, Moinbagh, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    coordsVerified: false,
    mapsUrl: "",
    active: true,
  },
  {
    id: "tappachabutra",
    name: "Tappachabutra",
    phones: ["9281182700", "9281186017"],
    address: "Asif Nagar, Jhirra, near Ganj-e-Shaheed Dargah, Tappachabutra, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    coordsVerified: false,
    mapsUrl: "",
    active: true,
  },
  {
    id: "santoshnagar",
    name: "Santoshnagar",
    phones: ["7601036393", "7095002154"],
    address: "Champapet Road, beside Lucky Restaurant, Santoshnagar, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    coordsVerified: false,
    mapsUrl: "",
    active: true,
  },
  {
    id: "attapur",
    name: "Attapur",
    phones: ["8897783737", "8897746611"],
    address: "Opp. Pillar No. 194, 3rd floor, beside Alpha Hospital, Attapur, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    coordsVerified: false,
    mapsUrl: "",
    active: true,
  },
  {
    id: "mumtazbagh",
    name: "Mumtazbagh",
    phones: ["8247789274"],
    address: "Salala Mumtaz-Bagh, opp. Light Office, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    coordsVerified: false,
    mapsUrl: "",
    active: true,
  },
  {
    id: "nizamabad",
    name: "Nizamabad",
    phones: ["9133814320"],
    address: "Ahmedi Market, beside Hina Collection, Nizamabad",
    city: "Nizamabad",
    lat: null,
    lng: null,
    coordsVerified: false,
    mapsUrl: "",
    active: true,
  },
];

export function mapsLink(b: Branch) {
  if (b.mapsUrl) return b.mapsUrl;
  if (hasVerifiedLocation(b)) return `https://www.google.com/maps?q=${b.lat},${b.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("AB Glow " + b.address)}`;
}

/** A branch can be used for distance calculations only with verified coordinates. */
export function hasVerifiedLocation(b: Branch) {
  return b.coordsVerified && typeof b.lat === "number" && typeof b.lng === "number";
}

export function branchIssues(b: Branch): string[] {
  const out: string[] = [];
  if (/TBA/i.test(b.address)) out.push("Address not confirmed");
  if (b.lat === null || b.lng === null) out.push("No coordinates");
  else if (!b.coordsVerified) out.push("Coordinates not verified");
  if (!b.mapsUrl) out.push("No Google Maps link");
  if (!b.phones.length) out.push("No phone number");
  return out;
}
