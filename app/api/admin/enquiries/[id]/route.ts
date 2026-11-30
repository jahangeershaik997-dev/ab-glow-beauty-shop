import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { createRecord, fetchCustomers, fetchEnquiries, toEnquiry, updateRecord, validateEnquiryInput } from "@/lib/crm";
import { assignableStaff } from "@/lib/staff";

/**
 * Update an enquiry (stage, assignee, next action, note).
 * `linkCustomer: true` links it to the customer with the same phone, creating
 * that customer first if needed (only with a name and valid phone).
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const id = decodeURIComponent((await params).id);
  const b = await readJson<Record<string, unknown> & { expectedVersion?: number; note?: string; linkCustomer?: boolean }>(req);
  if (!b || !Number.isInteger(b.expectedVersion)) return jsonNoStore({ error: "Reload and try again." }, 400);
  const { expectedVersion, note, linkCustomer, ...fields } = b;
  const staffIds = (await assignableStaff()).map((s) => s.id);
  const v = validateEnquiryInput(fields, staffIds, true);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  const changes: Record<string, unknown> = { ...v.value };
  delete changes.source; // source is fixed once recorded

  if (linkCustomer) {
    const all = await fetchEnquiries();
    if (!all.ok) return jsonNoStore({ error: `Not saved: ${all.error}` }, 502);
    const e = all.items.find((x) => x.id === id);
    if (!e) return jsonNoStore({ error: "Enquiry not found." }, 404);
    const phone = (changes.phone as string) || e.phone;
    const name = (changes.name as string) || e.name;
    if (!phone) return jsonNoStore({ error: "Add the customer's phone number before linking." }, 400);
    const cust = await fetchCustomers();
    if (!cust.ok) return jsonNoStore({ error: `Not saved: ${cust.error}` }, 502);
    if (!cust.items.some((c) => c.phone === phone)) {
      if (!name || name.length < 2) return jsonNoStore({ error: "Add the customer's name before creating a customer record." }, 400);
      const c = await createRecord(
        "Customers",
        {
          phone,
          name,
          orderUpdatesConsent: "No",
          marketingConsent: e.marketingConsent,
          consentUpdatedAt: new Date().toISOString(),
          source: `Enquiry (${e.source})`,
        },
        g.session.name,
      );
      if (!c.ok && c.code !== 409) return sheetFailure(c)!;
    }
    changes.customerPhone = phone;
  }

  const n = typeof note === "string" ? note.trim().slice(0, 500) : "";
  if (n) changes.note = n;
  if (!Object.keys(changes).length) return jsonNoStore({ error: "Nothing to change." }, 400);
  const r = await updateRecord("Enquiries", id, expectedVersion!, changes, g.session.name);
  const fail = sheetFailure(r);
  if (fail) return fail;
  return jsonNoStore({ ok: true, enquiry: toEnquiry((r as { record: Record<string, unknown> }).record) });
}
