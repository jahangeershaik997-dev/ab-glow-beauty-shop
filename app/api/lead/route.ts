import { NextResponse } from "next/server";
import { isValidIndianPhone, normalizePhone } from "@/lib/format";
import { callSheet, sheetConfig } from "@/lib/sheet";
import { refreshCrm } from "@/lib/snapshot";

const AREAS = ["Kukatpally", "KPHB", "Miyapur", "Gachibowli", "Kondapur", "Other"];
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const tags = (v: unknown) => {
  if (!v || typeof v !== "object") return "";
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) if (/^[a-z_]{2,20}$/.test(k)) out[k] = clip(val, 120);
  return JSON.stringify(out).slice(0, 500);
};

/**
 * Website enquiry / sign-up. Two kinds:
 * - "offer" (default): the ₹100 first-order popup (phone only).
 * - "pickup-interest": the West Hyderabad pickup page form (name, area, message).
 * Both become a CRM enquiry with source "Website" plus campaign tags. Consent is required.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as {
    phone?: string;
    consent?: boolean;
    utm?: Record<string, string>;
    latestUtm?: Record<string, string>;
    page?: string;
    kind?: string;
    name?: string;
    area?: string;
    message?: string;
  };
  if (!b.phone || !isValidIndianPhone(b.phone)) return NextResponse.json({ error: "Please enter a valid 10-digit mobile number." }, { status: 400 });
  if (!b.consent) return NextResponse.json({ error: "Please tick the consent box so we can reply on WhatsApp." }, { status: 400 });
  if (!sheetConfig().url) return NextResponse.json({ error: "Sign-ups are not connected yet. Please message us on WhatsApp." }, { status: 503 });
  const kind = b.kind === "pickup-interest" ? "pickup-interest" : "offer";
  const area = AREAS.includes(String(b.area)) ? String(b.area) : "";
  const latest = b.latestUtm && Object.keys(b.latestUtm).length ? b.latestUtm : b.utm;
  const r = await callSheet("appendLead", {
    lead: {
      dateTime: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      createdAt: new Date().toISOString(),
      phone: normalizePhone(b.phone),
      whatsappConsent: "Yes",
      source: (latest && (latest.utm_source || latest.referrer)) || b.utm?.utm_source || b.utm?.referrer || "direct",
      utm: tags(b.utm),
      latestUtm: tags(latest),
      page: clip(b.page, 80),
      status: "New",
      name: clip(b.name, 80),
      area,
      ...(kind === "pickup-interest"
        ? {
            message: `West Hyderabad pickup interest${area ? ` (${area})` : ""}${b.message ? `: ${clip(b.message, 400)}` : ""}`,
            nextAction: "Reply on WhatsApp: pickup not open yet, share delivery options",
          }
        : {}),
    },
  });
  if (!r.ok) return NextResponse.json({ error: "Could not save your details. Please try again." }, { status: 502 });
  refreshCrm();
  return NextResponse.json({ ok: true });
}
