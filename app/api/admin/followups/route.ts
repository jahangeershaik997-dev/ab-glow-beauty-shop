import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { createRecord, newId, normalizeIndianPhone, validateFollowUpInput } from "@/lib/crm";
import { assignableFor, loadScoped } from "@/lib/scope-data";

export async function GET(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const d = await loadScoped(g.session);
  if (!d.ok) return jsonNoStore({ error: d.error }, 502);
  return jsonNoStore({ ok: true, followUps: d.followUps });
}

/** Create a reminder linked to a customer and/or enquiry this login can see. Nothing is sent automatically. */
export async function POST(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const b = await readJson(req);
  if (!b) return jsonNoStore({ error: "Invalid request." }, 400);
  const staffIds = (await assignableFor(g.session)).map((s) => s.id);
  const v = validateFollowUpInput(b, staffIds);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  const customerPhone = b.customerPhone ? normalizeIndianPhone(String(b.customerPhone)) : "";
  const enquiryId = b.enquiryId ? String(b.enquiryId).slice(0, 40) : "";
  if (!customerPhone && !enquiryId) return jsonNoStore({ error: "Link the follow-up to a customer or an enquiry." }, 400);
  const d = await loadScoped(g.session);
  if (!d.ok) return jsonNoStore({ error: `Not saved: ${d.error}` }, 502);
  if (customerPhone && !d.customers.some((x) => x.phone === customerPhone)) return jsonNoStore({ error: "That customer was not found." }, 400);
  if (enquiryId && !d.enquiries.some((x) => x.id === enquiryId)) return jsonNoStore({ error: "That enquiry was not found." }, 400);
  const id = newId("FUP");
  const r = await createRecord(
    "FollowUps",
    { ...v.value, id, status: "Open", customerPhone, enquiryId, createdAt: new Date().toISOString() },
    g.session.name,
  );
  const fail = sheetFailure(r);
  if (fail) return fail;
  return jsonNoStore({ ok: true, id });
}
