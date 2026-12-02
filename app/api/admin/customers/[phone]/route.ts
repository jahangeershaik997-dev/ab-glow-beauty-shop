import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { normalizeIndianPhone, toCustomer, updateRecord, validateCustomerInput } from "@/lib/crm";
import { loadScoped } from "@/lib/scope-data";

/** Update customer details / consents, or add a note. Phone (the key) can't change. */
export async function PATCH(req: Request, { params }: { params: Promise<{ phone: string }> }) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const phone = normalizeIndianPhone(decodeURIComponent((await params).phone));
  if (!phone) return jsonNoStore({ error: "Invalid phone." }, 400);
  const b = await readJson<Record<string, unknown> & { expectedVersion?: number; note?: string }>(req);
  if (!b || !Number.isInteger(b.expectedVersion)) return jsonNoStore({ error: "Reload and try again." }, 400);
  const { expectedVersion, note, phone: _ignored, ...fields } = b;
  void _ignored;
  const v = validateCustomerInput(fields, true);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  const changes: Record<string, unknown> = { ...v.value };
  if (Array.isArray(changes.tags)) changes.tags = (changes.tags as string[]).join(", ");
  const d = await loadScoped(g.session);
  if (!d.ok) return jsonNoStore({ error: `Not saved: ${d.error}` }, 502);
  const c = d.customers.find((x) => x.phone === phone);
  if (!c) return jsonNoStore({ error: "Customer not found." }, 404);
  // Only the owner can move a customer to another branch.
  if (g.session.role !== "owner") delete changes.preferredBranchId;
  if (changes.orderUpdatesConsent !== undefined || changes.marketingConsent !== undefined) {
    // Record when consent changed (the Sheet only writes fields that actually differ).
    if (c && (c.orderUpdatesConsent !== changes.orderUpdatesConsent || c.marketingConsent !== changes.marketingConsent))
      changes.consentUpdatedAt = new Date().toISOString();
  }
  const n = typeof note === "string" ? note.trim().slice(0, 500) : "";
  if (n) changes.note = n;
  if (!Object.keys(changes).length) return jsonNoStore({ error: "Nothing to change." }, 400);
  const r = await updateRecord("Customers", phone, expectedVersion!, changes, g.session.name);
  const fail = sheetFailure(r);
  if (fail) return fail;
  return jsonNoStore({ ok: true, customer: toCustomer((r as { record: Record<string, unknown> }).record) });
}
