import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { createRecord, newId, validateEnquiryInput } from "@/lib/crm";
import { assignableFor, loadScoped } from "@/lib/scope-data";
import { loadStoreFresh } from "@/lib/store";

export async function GET(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const d = await loadScoped(g.session);
  if (!d.ok) return jsonNoStore({ error: d.error }, 502);
  return jsonNoStore({ ok: true, enquiries: d.enquiries });
}

/** Staff record an enquiry by hand (Instagram DM, WhatsApp chat, walk-in, call). */
export async function POST(req: Request) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const b = await readJson(req);
  if (!b) return jsonNoStore({ error: "Invalid request." }, 400);
  const staffIds = (await assignableFor(g.session)).map((s) => s.id);
  const v = validateEnquiryInput(b, staffIds);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  if (v.value.source === "Website") return jsonNoStore({ error: "Website enquiries are created automatically from the site's forms." }, 400);
  if (g.session.role !== "owner") {
    if (!g.session.branchId) return jsonNoStore({ error: "Your login has no branch yet. Ask the owner to set it." }, 403);
    v.value.branchId = g.session.branchId; // branch logins always record for their own branch
  } else if (v.value.branchId) {
    const store = await loadStoreFresh();
    if (!store.branches.some((x) => x.id === v.value.branchId)) return jsonNoStore({ error: "Unknown branch." }, 400);
  }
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
