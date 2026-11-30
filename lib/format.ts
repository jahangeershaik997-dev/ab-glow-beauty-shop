export function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export function isValidIndianPhone(p: string) {
  return /^[6-9]\d{9}$/.test(p.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""));
}

export function normalizePhone(p: string) {
  return p.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
}
