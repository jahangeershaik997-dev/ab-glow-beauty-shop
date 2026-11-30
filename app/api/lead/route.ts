import { NextResponse } from "next/server";
import { isValidIndianPhone, normalizePhone } from "@/lib/format";
import { postToSheet } from "@/lib/sheet";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { phone?: string; consent?: boolean; utm?: Record<string, string>; page?: string };
  if (!b.phone || !isValidIndianPhone(b.phone)) return NextResponse.json({ error: "Invalid number" }, { status: 400 });
  if (!b.consent) return NextResponse.json({ error: "Consent required" }, { status: 400 });
  await postToSheet({
    type: "lead",
    dateTime: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    phone: normalizePhone(b.phone),
    whatsappConsent: "Yes",
    source: b.utm?.utm_source || b.utm?.referrer || "direct",
    utm: JSON.stringify(b.utm || {}),
    page: b.page || "",
    status: "New",
  });
  return NextResponse.json({ ok: true });
}
