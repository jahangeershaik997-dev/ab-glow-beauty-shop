/**
 * Normalise an Indian mobile number to 10 digits, or "" if it isn't one.
 * Accepts "+91 98765 43210", "09876543210", "919876543210", "98765-43210".
 */
export function normalizeIndianPhone(input: string): string {
  let d = String(input || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  else if (d.length === 13 && d.startsWith("091")) d = d.slice(3);
  return /^[6-9]\d{9}$/.test(d) ? d : "";
}
