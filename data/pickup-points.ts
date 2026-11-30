/**
 * Pickup points are kept separate from the 7 delivery branches.
 * A pickup point never dispatches deliveries; it only holds confirmed orders for collection.
 *
 * The villa pilot starts as "proposed" with every detail blank. Nothing here is shown to
 * customers until the owner fills the details in /admin → Branches & delivery and sets it
 * to "ready" (see pickupReadiness below). The exact address is shown only when
 * `addressApproved` is true.
 */

export type PickupStatus = "proposed" | "ready" | "paused";
export type PickupAccess = "" | "walk-in" | "confirmed-orders-only";
export type YesNoUnknown = "" | "yes" | "no";

export type PickupPoint = {
  id: string; // e.g. "pickup-west-hyd" (also used as the order's location id for staff scoping)
  slug: string; // public page: /pickup/<slug>
  name: string; // internal name
  publicName: string; // shown to customers
  area: string; // public area label, e.g. "Kukatpally" — only once confirmed
  pincode: string; // used for order numbers AB<pincode>-NN
  address: string; // exact address — public only if addressApproved
  addressApproved: boolean;
  lat: number | null;
  lng: number | null;
  coordsVerified: boolean;
  mapsUrl: string;
  phone: string;
  hours: string; // e.g. "Mon–Sat 11 am – 8 pm"
  instructions: string; // e.g. "Ring the bell at gate 2. Show your order number."
  access: PickupAccess;
  refrigerated: YesNoUnknown; // suitable refrigerated storage on site
  pickupFee: number | null; // ₹; null = not decided
  coldPackOnPickup: YesNoUnknown; // does the cold-pack fee apply to pickup? "" = not decided
  status: PickupStatus;
};

export const PICKUP_SLUG = "west-hyderabad";

export const defaultPickupPoints: PickupPoint[] = [
  {
    id: "pickup-west-hyd",
    slug: PICKUP_SLUG,
    name: "Villa pickup point (pilot)",
    publicName: "",
    area: "",
    pincode: "",
    address: "",
    addressApproved: false,
    lat: null,
    lng: null,
    coordsVerified: false,
    mapsUrl: "",
    phone: "",
    hours: "",
    instructions: "",
    access: "",
    refrigerated: "",
    pickupFee: null,
    coldPackOnPickup: "",
    status: "proposed",
  },
];

/** What is still missing before a pickup point may go live. Empty list = ready to publish. */
export function pickupReadiness(p: PickupPoint): string[] {
  const missing: string[] = [];
  if (!p.publicName.trim()) missing.push("Public name");
  if (!/^\d{6}$/.test(p.pincode)) missing.push("Pincode");
  if (!/^[6-9]\d{9}$/.test(p.phone)) missing.push("Contact number");
  if (!p.hours.trim()) missing.push("Pickup hours");
  if (!p.access) missing.push("Walk-in or confirmed orders only");
  if (p.refrigerated !== "yes") missing.push("Refrigerated storage confirmed");
  if (p.pickupFee === null) missing.push("Pickup charge (₹0 is allowed)");
  if (!p.coldPackOnPickup) missing.push("Whether the cold-pack fee applies to pickup");
  if (!p.instructions.trim()) missing.push("Pickup instructions");
  return missing;
}

/** Publicly visible = owner set it to ready AND every required detail is filled. */
export function isPickupPublic(p: PickupPoint) {
  return p.status === "ready" && pickupReadiness(p).length === 0;
}

/** Directions are shown only for an approved address with verified coordinates. */
export function pickupDirections(p: PickupPoint): string | null {
  if (!p.addressApproved || !p.coordsVerified || p.lat === null || p.lng === null) return null;
  return p.mapsUrl || `https://www.google.com/maps?q=${p.lat},${p.lng}`;
}

export const PICKUP_WAIT_NOTE = "Wait for pickup confirmation before travelling.";
