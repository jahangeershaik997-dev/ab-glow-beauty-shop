/**
 * Delivery coverage defaults (used when the Google Sheet is not connected).
 *
 * IMPORTANT: a pincode is assigned to a branch only if it is listed in
 * `defaultCoverage`. There is no fallback branch. Unlisted pincodes inside a
 * delivery zone show "Please contact us to confirm delivery to this pincode."
 *
 * Only add a pincode here once the owner has confirmed which branch serves it.
 * Manage the live list in /admin → Branches & delivery.
 */
import { site } from "@/config/site";
import type { DeliverySettings } from "@/lib/types";

/** Nizamabad town pincodes. Nizamabad has a single branch, so these map to it. */
const nizamabadTown = ["503001", "503002", "503003"];

export const defaultCoverage: Record<string, string> = Object.fromEntries(
  nizamabadTown.map((p) => [p, "nizamabad"]),
);

export const defaultSettings: DeliverySettings = {
  deliveryFee: site.delivery.fee,
  coldPackFee: site.delivery.coldPackFee,
  cutoffHour: site.delivery.cutoffHour,
  etaMinHours: site.delivery.etaMinHours,
  etaMaxHours: site.delivery.etaMaxHours,
  maxDistanceKm: site.delivery.maxDistanceKm,
  codEnabled: site.cod.enabled,
  codFee: site.cod.fee,
  hyderabadPinFrom: 500001,
  hyderabadPinTo: 500100,
  extraHyderabadPincodes: [],
  nizamabadPincodes: nizamabadTown,
  coupons: [{ code: site.coupon.code, amount: site.coupon.amount, percent: false, minSubtotal: site.coupon.minSubtotal }],
};
