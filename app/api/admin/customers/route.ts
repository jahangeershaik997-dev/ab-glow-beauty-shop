import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { createRecord, normalizeIndianPhone, validateCustomerInput } from "@/lib/crm";
import { loadScoped } from "@/lib/scope-data";

/** Search customers by name or phone, limited to what this login may see. */
export async function GET(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const d = await loadScoped(g.session);
  if (!d.ok) return jsonNoStore({ error: d.error }, 502);
  const q = (new URL(req.url).searchParams.get("q") || "").trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  const phone = normalizeIndianPhone(q);
  const items = q
    ? d.customers.filter((c) => c.name.toLowerCase().includes(q) || (phone ? c.phone === phone : digits.length >= 4 && c.phone.includes(digits)))
    : d.customers;
  return jsonNoStore({ ok: true, customers: items.slice(0, 200) });
}

/** Add a customer by hand. Branch logins always add to their own branch. */
export async function POST(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const b = await readJson(req);
  if (!b) return jsonNoStore({ error: "Invalid request." }, 400);
  const v = validateCustomerInput(b);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  if (g.session.role !== "owner") {
    if (!g.session.branchId) return jsonNoStore({ error: "Your login has no branch yet. Ask the owner to set it." }, 403);
    v.value.preferredBranchId = g.session.branchId;
  }
  const d = await loadScoped(g.session);
  if (!d.ok) return jsonNoStore({ error: `Not saved: ${d.error}` }, 502);
  if (d.allCustomerPhones.has(v.value.phone!)) {
    const visible = d.customers.some((c) => c.phone === v.value.phone);
    return jsonNoStore(
      visible
        ? { error: "A customer with this phone number already exists.", existingPhone: v.value.phone }
        : { error: "This number is already a customer of another branch. Ask the owner to share or move them." },
      409,
    );
  }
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
  if (!r.ok && r.code === 409) return jsonNoStore({ error: "A customer with this phone number already exists." }, 409);
  const fail = sheetFailure(r);
  if (fail) return fail;
  return jsonNoStore({ ok: true, phone: v.value.phone });
}
