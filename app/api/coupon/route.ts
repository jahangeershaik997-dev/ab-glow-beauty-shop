import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { couponLabel, findCoupon } from "@/lib/coupons";
import { couponUsed } from "@/lib/sheet";
import { isValidIndianPhone, normalizePhone } from "@/lib/format";

export async function POST(req: Request) {
  const { code, phone } = (await req.json().catch(() => ({}))) as { code?: string; phone?: string };
  const c = findCoupon((await getStore()).settings.coupons, code);
  if (!c)
    return NextResponse.json({ ok: false, message: "This coupon code is not valid." });
  if (!phone || !isValidIndianPhone(phone))
    return NextResponse.json({ ok: false, message: "Enter your mobile number first, then apply the coupon." });
  const used = await couponUsed(normalizePhone(phone));
  if (used === null) return NextResponse.json({ ok: false, message: "Could not check the coupon right now. Please try again." });
  if (used)
    return NextResponse.json({ ok: false, message: "This coupon has already been used on this number." });
  return NextResponse.json({ ok: true, amount: c.amount, minSubtotal: c.minSubtotal, message: `${c.code} applied: ${couponLabel(c)}.` });
}
