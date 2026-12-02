import "server-only";
import crypto from "node:crypto";
import { callSheet, sheetConfig, type SheetResult } from "./sheet";
import { normalizeIndianPhone } from "./phone";
import { getSnapshot, refreshCrm, type Snapshot } from "./snapshot";

export { normalizeIndianPhone };

export const ENQUIRY_STAGES = ["New", "Contacted", "Interested", "Converted", "Closed"] as const;
export const ENQUIRY_SOURCES = ["Website", "Instagram", "WhatsApp", "Walk-in", "Phone call", "Other"] as const;
export const FOLLOWUP_STATUSES = ["Open", "Done", "Cancelled"] as const;
export type YesNo = "Yes" | "No";
export const CUSTOMER_TAGS = ["VIP", "Wholesale", "Influencer", "Complaint", "Do not disturb"] as const;
export const parseTags = (v: unknown) =>
  String(v ?? "").split(/[,|]+/).map((t) => t.trim()).filter((t): t is string => (CUSTOMER_TAGS as readonly string[]).includes(t));

export type Customer = {
  phone: string;
  name: string;
  area: string;
  address: string;
  landmark: string;
  pincode: string;
  preferredBranchId: string;
  orderUpdatesConsent: YesNo;
  marketingConsent: YesNo;
  consentUpdatedAt: string;
  source: string;
  notes: string;
  tags: string[];
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  version: number;
};

export type Enquiry = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  source: string;
  message: string;
  stage: string;
  assignedTo: string;
  nextAction: string;
  nextActionAt: string;
  customerPhone: string;
  branchId: string;
  marketingConsent: YesNo;
  notes: string;
  createdBy: string;
  updatedAt: string;
  version: number;
  area: string;
  /** Campaign tags (JSON) at first visit and at the latest campaign visit. */
  utm: string;
  latestUtm: string;
};

export type FollowUp = {
  id: string;
  dueAt: string;
  assignedTo: string;
  note: string;
  status: string;
  customerPhone: string;
  enquiryId: string;
  createdAt: string;
  createdBy: string;
  doneAt: string;
  updatedAt: string;
  version: number;
};

const s = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const yn = (v: unknown): YesNo => (v === true || /^(yes|true)$/i.test(s(v)) ? "Yes" : "No");
const iso = (v: unknown) => {
  const t = Date.parse(s(v));
  return isNaN(t) ? "" : new Date(t).toISOString();
};

export const toCustomer = (r: Record<string, unknown>): Customer => ({
  phone: normalizeIndianPhone(s(r.phone)) || s(r.phone),
  name: s(r.name),
  area: s(r.area),
  address: s(r.address),
  landmark: s(r.landmark),
  pincode: s(r.pincode).replace(/\D/g, ""),
  preferredBranchId: s(r.preferredBranchId),
  orderUpdatesConsent: yn(r.orderUpdatesConsent),
  marketingConsent: yn(r.marketingConsent),
  consentUpdatedAt: iso(r.consentUpdatedAt),
  source: s(r.source),
  notes: s(r.notes),
  tags: parseTags(r.tags),
  createdAt: iso(r.createdAt),
  createdBy: s(r.createdBy),
  updatedAt: s(r.updatedAt),
  version: Number(r.version) || 0,
});

export const toEnquiry = (r: Record<string, unknown>): Enquiry => ({
  id: s(r.id),
  createdAt: iso(r.createdAt),
  name: s(r.name),
  phone: normalizeIndianPhone(s(r.phone)) || s(r.phone),
  source: s(r.source) || "Other",
  message: s(r.message),
  stage: s(r.stage) || "New",
  assignedTo: s(r.assignedTo),
  nextAction: s(r.nextAction),
  nextActionAt: iso(r.nextActionAt),
  customerPhone: s(r.customerPhone),
  branchId: s(r.branchId),
  marketingConsent: yn(r.marketingConsent),
  notes: s(r.notes),
  createdBy: s(r.createdBy),
  updatedAt: s(r.updatedAt),
  version: Number(r.version) || 0,
  area: s(r.area),
  utm: s(r.utm),
  latestUtm: s(r.latestUtm),
});

export const toFollowUp = (r: Record<string, unknown>): FollowUp => ({
  id: s(r.id),
  dueAt: iso(r.dueAt),
  assignedTo: s(r.assignedTo),
  note: s(r.note),
  status: s(r.status) || "Open",
  customerPhone: s(r.customerPhone),
  enquiryId: s(r.enquiryId),
  createdAt: iso(r.createdAt),
  createdBy: s(r.createdBy),
  doneAt: iso(r.doneAt),
  updatedAt: s(r.updatedAt),
  version: Number(r.version) || 0,
});

type Fetched<T> = { ok: true; items: T[] } | { ok: false; error: string };

async function list<T>(action: string, field: string, map: (r: Record<string, unknown>) => T): Promise<Fetched<T>> {
  if (!sheetConfig().configured) return { ok: false, error: "setup" };
  const snap = await getSnapshot();
  if (snap && snap.ok) return { ok: true, items: ((snap.data[field as keyof Snapshot] as Record<string, unknown>[]) || []).map(map) };
  if (snap && !snap.ok) return { ok: false, error: snap.error };
  const r = await callSheet<Record<string, Record<string, unknown>[]>>(action);
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true, items: ((r as Record<string, unknown>)[field] as Record<string, unknown>[] | undefined || []).map(map) };
}

export const fetchCustomers = () => list("listCustomers", "customers", toCustomer);
export const fetchEnquiries = () => list("listEnquiries", "enquiries", toEnquiry);
export const fetchFollowUps = () => list("listFollowUps", "followUps", toFollowUp);

export function newId(prefix: string) {
  return `${prefix}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

export async function createRecord(tab: string, item: Record<string, unknown>, actor: string): Promise<SheetResult<{ record: Record<string, unknown> }>> {
  const r = await callSheet<{ record: Record<string, unknown> }>("createRecord", { tab, item: { ...item, createdBy: actor }, actor });
  if (r.ok) refreshCrm();
  return r;
}

export async function updateRecord(
  tab: string,
  key: string,
  expectedVersion: number,
  changes: Record<string, unknown>,
  actor: string,
): Promise<SheetResult<{ record: Record<string, unknown> }>> {
  const r = await callSheet<{ record: Record<string, unknown> }>("updateRecord", { tab, key, expectedVersion, changes, actor });
  if (r.ok) refreshCrm();
  return r;
}

// ── Time (Asia/Kolkata) ──────────────────────────────────────────────────────

export const IST = "Asia/Kolkata";

/** YYYY-MM-DD of an instant in IST. */
export function istDay(t: Date | string | number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
}

/** "2026-11-30T15:30" typed by staff (IST wall clock) → ISO instant. */
export function istLocalToIso(v: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}:00+05:30`);
  return isNaN(t) ? null : new Date(t).toISOString();
}

export type Bucket = "overdue" | "today" | "upcoming" | "closed";

/** Overdue = open and due before now; Today = later today (IST); Upcoming = after today. */
export function followUpBucket(f: Pick<FollowUp, "status" | "dueAt">, now = new Date()): Bucket {
  if (f.status !== "Open") return "closed";
  const due = Date.parse(f.dueAt);
  if (isNaN(due) || due < now.getTime()) return "overdue";
  return istDay(due) === istDay(now) ? "today" : "upcoming";
}

// ── Validation ───────────────────────────────────────────────────────────────

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
type V<T> = { ok: true; value: T } | { ok: false; error: string };

export function validateCustomerInput(raw: Record<string, unknown>, partial = false): V<Partial<Customer>> {
  const out: Partial<Customer> = {};
  if (!partial || raw.phone !== undefined) {
    const p = normalizeIndianPhone(s(raw.phone));
    if (!p) return { ok: false, error: "Enter a valid 10-digit Indian mobile number." };
    out.phone = p;
  }
  if (!partial || raw.name !== undefined) {
    const n = text(raw.name, 80);
    if (n.length < 2) return { ok: false, error: "Name is required." };
    out.name = n;
  }
  for (const [k, max] of [["area", 80], ["address", 400], ["landmark", 120], ["preferredBranchId", 40]] as const)
    if (raw[k] !== undefined) out[k] = text(raw[k], max);
  if (raw.pincode !== undefined) {
    const pin = s(raw.pincode).replace(/\D/g, "");
    if (pin && !/^\d{6}$/.test(pin)) return { ok: false, error: "Pincode must be 6 digits." };
    out.pincode = pin;
  }
  for (const k of ["orderUpdatesConsent", "marketingConsent"] as const) if (raw[k] !== undefined) out[k] = yn(raw[k]);
  if (raw.tags !== undefined) out.tags = parseTags(Array.isArray(raw.tags) ? raw.tags.join(",") : raw.tags);
  return { ok: true, value: out };
}

export function validateEnquiryInput(raw: Record<string, unknown>, staffIds: string[], partial = false): V<Partial<Enquiry>> {
  const out: Partial<Enquiry> = {};
  if (raw.phone !== undefined || !partial) {
    const ph = s(raw.phone).trim();
    if (ph) {
      const p = normalizeIndianPhone(ph);
      if (!p) return { ok: false, error: "Enter a valid 10-digit Indian mobile number, or leave it empty." };
      out.phone = p;
    } else out.phone = "";
  }
  if (raw.name !== undefined) out.name = text(raw.name, 80);
  if (!partial && !out.phone && !out.name) return { ok: false, error: "Enter at least a name or a phone number." };
  if (raw.source !== undefined || !partial) {
    const src = s(raw.source);
    if (!(ENQUIRY_SOURCES as readonly string[]).includes(src)) return { ok: false, error: "Choose where the enquiry came from." };
    out.source = src;
  }
  if (raw.stage !== undefined) {
    if (!(ENQUIRY_STAGES as readonly string[]).includes(s(raw.stage))) return { ok: false, error: "Invalid stage." };
    out.stage = s(raw.stage);
  }
  if (raw.assignedTo !== undefined) {
    const a = s(raw.assignedTo);
    if (a && !staffIds.includes(a)) return { ok: false, error: "Choose an active staff member." };
    out.assignedTo = a;
  }
  if (raw.message !== undefined) out.message = text(raw.message, 600);
  if (raw.nextAction !== undefined) out.nextAction = text(raw.nextAction, 200);
  if (raw.nextActionAt !== undefined) {
    const v = s(raw.nextActionAt);
    if (v) {
      const t = istLocalToIso(v) || iso(v);
      if (!t) return { ok: false, error: "Next action date/time is not valid." };
      out.nextActionAt = t;
    } else out.nextActionAt = "";
  }
  if (raw.branchId !== undefined) out.branchId = text(raw.branchId, 40);
  if (raw.marketingConsent !== undefined) out.marketingConsent = yn(raw.marketingConsent);
  return { ok: true, value: out };
}

export function validateFollowUpInput(raw: Record<string, unknown>, staffIds: string[], partial = false): V<Partial<FollowUp>> {
  const out: Partial<FollowUp> = {};
  if (raw.dueAt !== undefined || !partial) {
    const t = istLocalToIso(s(raw.dueAt)) || (partial ? iso(raw.dueAt) : "");
    if (!t) return { ok: false, error: "Choose a due date and time." };
    out.dueAt = t;
  }
  if (raw.assignedTo !== undefined || !partial) {
    const a = s(raw.assignedTo);
    if (!staffIds.includes(a)) return { ok: false, error: "Assign the follow-up to an active staff member." };
    out.assignedTo = a;
  }
  if (raw.note !== undefined || !partial) {
    const n = text(raw.note, 500);
    if (!n) return { ok: false, error: "Write what needs to be done." };
    out.note = n;
  }
  if (raw.status !== undefined) {
    if (!(FOLLOWUP_STATUSES as readonly string[]).includes(s(raw.status))) return { ok: false, error: "Invalid status." };
    out.status = s(raw.status);
    out.doneAt = out.status === "Done" ? new Date().toISOString() : "";
  }
  return { ok: true, value: out };
}
