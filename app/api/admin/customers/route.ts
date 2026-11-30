import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { createRecord, fetchCustomers, normalizeIndianPhone, validateCustomerInput } from "@/lib/crm";

/** Search customers by name or phone (any staff). */
export async function GET(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const r = await fetchCustomers();
  if (!r.ok) return jsonNoStore({ error: r.error }, 502);
  const q = (new URL(req.url).searchParams.get("q") || "").trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  const phone = normalizeIndianPhone(q);
  const items = q
    ? r.items.filter((c) => c.name.toLowerCase().includes(q) || (phone ? c.phone === phone : digits.length >= 4 && c.phone.includes(digits)))
    : r.items;
  return jsonNoStore({ ok: true, customers: items.slice(0, 200) });
}

/** Add a customer by hand (walk-in, phone call). Phone must be unique. */
export async function POST(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const b = await readJson(req);
  if (!b) return jsonNoStore({ error: "Invalid request." }, 400);
  const v = validateCustomerInput(b);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  const r = await createRecord(
    "Customers",
    {
      orderUpdatesConsent: "No",
      marketingConsent: "No",
      ...v.value,
      consentUpdatedAt: new Date().toISOString(),
      source: String(b.source || "Added by staff").slice(0, 40),
    },
    g.session.name,
  );
  if (!r.ok && r.code === 409)
    return jsonNoStore({ error: "A customer with this phone number already exists.", existingPhone: v.value.phone }, 409);
  const fail = sheetFailure(r);
  if (fail) return fail;
  return jsonNoStore({ ok: true, phone: v.value.phone });
}
