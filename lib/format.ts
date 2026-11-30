import { normalizeIndianPhone } from "./phone";

export function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export function isValidIndianPhone(p: string) {
  return normalizeIndianPhone(p) !== "";
}

export function normalizePhone(p: string) {
  return normalizeIndianPhone(p);
}
