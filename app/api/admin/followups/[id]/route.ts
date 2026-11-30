import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { toFollowUp, updateRecord, validateFollowUpInput } from "@/lib/crm";
import { assignableStaff } from "@/lib/staff";

/** Reschedule, reassign, edit the note, or mark Done / Cancelled. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireStaff(req);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const id = decodeURIComponent((await params).id);
  const b = await readJson<Record<string, unknown> & { expectedVersion?: number }>(req);
  if (!b || !Number.isInteger(b.expectedVersion)) return jsonNoStore({ error: "Reload and try again." }, 400);
  const { expectedVersion, ...fields } = b;
  const staffIds = (await assignableStaff()).map((s) => s.id);
  const v = validateFollowUpInput(fields, staffIds, true);
  if (!v.ok) return jsonNoStore({ error: v.error }, 400);
  if (!Object.keys(v.value).length) return jsonNoStore({ error: "Nothing to change." }, 400);
  const r = await updateRecord("FollowUps", id, expectedVersion!, v.value, g.session.name);
  const fail = sheetFailure(r);
  if (fail) return fail;
  return jsonNoStore({ ok: true, followUp: toFollowUp((r as { record: Record<string, unknown> }).record) });
}
