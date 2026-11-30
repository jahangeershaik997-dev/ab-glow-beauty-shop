import { NextResponse } from "next/server";
import { isValidIndianPhone, normalizePhone } from "@/lib/format";
import { callSheet, sheetConfig } from "@/lib/sheet";
import { refreshCrm } from "@/lib/snapshot";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { phone?: string; consent?: boolean; utm?: Record<string, string>; page?: string };
  if (!b.phone || !isValidIndianPhone(b.phone)) return NextResponse.json({ error: "Invalid number" }, { status: 400 });
  if (!b.consent) return NextResponse.json({ error: "Consent required" }, { status: 400 });
  if (!sheetConfig().url) return NextResponse.json({ error: "Sign-ups are not connected yet. Please message us on WhatsApp." }, { status: 503 });
  const r = await callSheet("appendLead", { lead: {
    dateTime: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    phone: normalizePhone(b.phone),
    whatsappConsent: "Yes",
    source: b.utm?.utm_source || b.utm?.referrer || "direct",
    utm: JSON.stringify(b.utm || {}),
    page: b.page || "",
    status: "New",
    createdAt: new Date().toISOString(),
  } });
  if (!r.ok) return NextResponse.json({ error: "Could not save your number. Please try again." }, { status: 502 });
  refreshCrm();
  return NextResponse.json({ ok: true });
}
