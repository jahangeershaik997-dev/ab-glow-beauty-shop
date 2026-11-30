import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { couponUsed } from "@/lib/sheet";
import { isValidIndianPhone, normalizePhone } from "@/lib/format";

export async function POST(req: Request) {
  const { code, phone } = (await req.json().catch(() => ({}))) as { code?: string; phone?: string };
  if (!code || code.trim().toUpperCase() !== site.coupon.code)
    return NextResponse.json({ ok: false, message: "This coupon code is not valid." });
  if (!phone || !isValidIndianPhone(phone))
    return NextResponse.json({ ok: false, message: "Enter your mobile number first, then apply the coupon." });
  if (await couponUsed(normalizePhone(phone)))
    return NextResponse.json({ ok: false, message: "This coupon has already been used on this number." });
  return NextResponse.json({ ok: true, amount: site.coupon.amount, message: `${site.coupon.code} applied.` });
}
