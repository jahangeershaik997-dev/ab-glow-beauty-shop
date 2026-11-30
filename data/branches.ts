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
  /** TODO: add coordinates */
  lat: number | null;
  lng: number | null;
  /** TODO: add Google Maps share link */
  mapsUrl: string;
};

export const branches: Branch[] = [
  {
    id: "barkas",
    name: "Barkas",
    isHeadOffice: true,
    phones: ["6305927791", "9703029504"],
    address: "Beside Bakoban Hospital, opp. Get-Fit Gym, 1st floor above Bin-Aifan Medical, Barkas, Hyderabad",
    city: "Hyderabad",
    lat: null, // TODO
    lng: null, // TODO
    mapsUrl: "", // TODO
  },
  {
    id: "moinbagh",
    name: "Moinbagh",
    phones: ["6301920952", "9014439950"],
    address: "Address TBA, Moinbagh, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    mapsUrl: "",
  },
  {
    id: "tappachabutra",
    name: "Tappachabutra",
    phones: ["9281182700", "9281186017"],
    address: "Asif Nagar, Jhirra, near Ganj-e-Shaheed Dargah, Tappachabutra, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    mapsUrl: "",
  },
  {
    id: "santoshnagar",
    name: "Santoshnagar",
    phones: ["7601036393", "7095002154"],
    address: "Champapet Road, beside Lucky Restaurant, Santoshnagar, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    mapsUrl: "",
  },
  {
    id: "attapur",
    name: "Attapur",
    phones: ["8897783737", "8897746611"],
    address: "Opp. Pillar No. 194, 3rd floor, beside Alpha Hospital, Attapur, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    mapsUrl: "",
  },
  {
    id: "mumtazbagh",
    name: "Mumtazbagh",
    phones: ["8247789274"],
    address: "Salala Mumtaz-Bagh, opp. Light Office, Hyderabad",
    city: "Hyderabad",
    lat: null,
    lng: null,
    mapsUrl: "",
  },
  {
    id: "nizamabad",
    name: "Nizamabad",
    phones: ["9133814320"],
    address: "Ahmedi Market, beside Hina Collection, Nizamabad",
    city: "Nizamabad",
    lat: null,
    lng: null,
    mapsUrl: "",
  },
];

export function getBranch(id: string) {
  return branches.find((b) => b.id === id);
}

export function mapsLink(b: Branch) {
  if (b.mapsUrl) return b.mapsUrl;
  if (b.lat !== null && b.lng !== null) return `https://www.google.com/maps?q=${b.lat},${b.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("AB Glow " + b.address)}`;
}
