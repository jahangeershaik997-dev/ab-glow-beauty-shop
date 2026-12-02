/**
 * Coupons, editable in /admin → Settings. One per line or comma:
 *   CODE AMOUNT [MIN]     e.g.  ABWEB100 100 500   (₹100 off on ₹500+)
 *                               GLOW10 10% 0       (10% off, no minimum)
 * Each number can use a coupon once (checked against past orders).
 */
export type Coupon = { code: string; amount: number; percent: boolean; minSubtotal: number };

export function parseCoupons(text: unknown): { coupons: Coupon[]; error?: string } {
  // The Sheet stores the saved list as JSON; the admin box sends plain text.
  if (Array.isArray(text)) text = formatCoupons(text as Coupon[]);
  else if (typeof text === "string" && text.trim().startsWith("[")) {
    try {
      text = formatCoupons(JSON.parse(text) as Coupon[]);
    } catch {
      return { coupons: [], error: "Saved coupon list is unreadable." };
    }
  }
  const parts = String(text ?? "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
  const coupons: Coupon[] = [];
  for (const p of parts) {
    const m = p.match(/^([A-Za-z0-9_-]{3,20})\s+(\d{1,5})(%?)(?:\s+(\d{1,6}))?$/);
    if (!m) return { coupons, error: `Coupon "${p}" should look like: CODE 100 500 or CODE 10% 0` };
    const c = { code: m[1].toUpperCase(), amount: Number(m[2]), percent: m[3] === "%", minSubtotal: Number(m[4] || 0) };
    if (c.percent && (c.amount < 1 || c.amount > 90)) return { coupons, error: `Coupon ${c.code}: percent must be 1–90.` };
    if (!coupons.some((x) => x.code === c.code)) coupons.push(c);
  }
  return { coupons };
}

export const formatCoupons = (cs: Coupon[]) =>
  cs.map((c) => `${c.code} ${c.amount}${c.percent ? "%" : ""} ${c.minSubtotal}`).join("\n");

export const findCoupon = (cs: Coupon[], code: string | null | undefined) =>
  code ? cs.find((c) => c.code === code.trim().toUpperCase()) || null : null;

export function couponDiscount(c: Coupon | null, subtotal: number) {
  if (!c || subtotal <= 0 || subtotal < c.minSubtotal) return 0;
  return Math.min(subtotal, c.percent ? Math.round((subtotal * c.amount) / 100) : c.amount);
}

export const couponLabel = (c: Coupon) =>
  `${c.percent ? `${c.amount}%` : `₹${c.amount}`} off${c.minSubtotal ? ` on ₹${c.minSubtotal}+` : ""}`;
