import type { Product } from "@/data/products";
import type { Branch } from "@/data/branches";
import type { PickupPoint } from "@/data/pickup-points";
import type { Coupon } from "./coupons";

/** Runtime-editable delivery settings (stored in the Sheet's Settings tab). */
export type DeliverySettings = {
  deliveryFee: number;
  coldPackFee: number;
  /** Orders at or after this hour (IST, 0–23) are delivered next morning. */
  cutoffHour: number;
  etaMinHours: number;
  etaMaxHours: number;
  /** Max straight-line distance (km) from a branch when assigning by location. */
  maxDistanceKm: number;
  codEnabled: boolean;
  codFee: number;
  /** Hyderabad zone: pincodes in this inclusive range, plus `extraHyderabadPincodes`. */
  hyderabadPinFrom: number;
  hyderabadPinTo: number;
  extraHyderabadPincodes: string[];
  /** Nizamabad zone pincodes (served only by Nizamabad branches). */
  nizamabadPincodes: string[];
  /** Coupon codes (edited in /admin → Settings). */
  coupons: Coupon[];
};

/** Everything the storefront needs, from the Sheet or from code defaults. */
export type StoreData = {
  products: Product[];
  branches: Branch[];
  /** Explicit pincode → branch id assignments. */
  coverage: Record<string, string>;
  settings: DeliverySettings;
  /** Pickup points (separate from branches). Only public-ready ones are offered to customers. */
  pickupPoints: PickupPoint[];
};

export type StoreSource = { source: "sheet" | "defaults"; error?: string; revs?: Record<string, number> };
