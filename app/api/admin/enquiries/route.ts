import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { createRecord, fetchEnquiries, newId, validateEnquiryInput } from "@/lib/crm";
import { assignableStaff } from "@/lib/staff";

export async function GET(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const r = await fetchEnquiries();
  if (!r.ok) return jsonNoStore({ error: r.error }, 502);
  return jsonNoStore({ ok: true, enquiries: r.items });
}

/** Staff record an enquiry by hand (Instagram DM, WhatsApp chat, walk-in, call). */
export async function POST(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const b = await readJson(req);
  if (!b) return jsonNoStore({ error: "Invalid request." }, 400);
  const staffIds = (await assignableStaff()).map((s) => s.id);
  const v = validateEnquiryInput(b, staffIds);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  if (v.value.source === "Website") return jsonNoStore({ error: "Website enquiries are created automatically from the site's forms." }, 400);
  const id = newId("ENQ");
  const r = await createRecord(
    "Enquiries",
    { stage: "New", assignedTo: g.session.uid, ...v.value, id, createdAt: new Date().toISOString(), marketingConsent: v.value.marketingConsent || "No" },
    g.session.name,
  );
  const fail = sheetFailure(r);
  if (fail) return fail;
  return jsonNoStore({ ok: true, id });
}
