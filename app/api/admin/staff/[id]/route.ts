import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { updateRecord } from "@/lib/crm";
import { loadStoreFresh } from "@/lib/store";
import { fetchStaff, hashPassword, passwordProblem, refreshStaff } from "@/lib/staff";

/**
 * Owner only: rename, enable/disable, or reset an operator's password.
 * Disabling or resetting bumps nothing the operator can see, but their existing
 * sessions stop working within ~30 s (active + password version are re-checked).
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireStaff(req, ["owner"]);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const id = decodeURIComponent((await params).id);
  const b = await readJson<{ expectedVersion?: number; name?: string; active?: boolean; password?: string; branchId?: string }>(req);
  if (!b || !Number.isInteger(b.expectedVersion)) return jsonNoStore({ error: "Reload and try again." }, 400);
  const staff = await fetchStaff();
  if (!staff) return jsonNoStore({ error: "Not saved: could not read staff accounts." }, 502);
  const cur = staff.find((s) => s.id === id);
  if (!cur) return jsonNoStore({ error: "Staff account not found." }, 404);
  const changes: Record<string, unknown> = {};
  if (b.name !== undefined) {
    const n = String(b.name).trim().slice(0, 60);
    if (n.length < 2) return jsonNoStore({ error: "Enter a name." }, 400);
    changes.name = n;
  }
  if (b.active !== undefined) changes.active = !!b.active;
  if (b.branchId !== undefined) {
    const store = await loadStoreFresh();
    if (!(store.branches.some((x) => x.id === b.branchId && x.active) || store.pickupPoints.some((x) => x.id === b.branchId))) return jsonNoStore({ error: "Choose an active branch." }, 400);
    changes.branchId = b.branchId;
  }
  if (b.password !== undefined) {
    const e = passwordProblem(String(b.password));
    if (e) return jsonNoStore({ error: e }, 400);
    changes.passwordHash = hashPassword(String(b.password));
    changes.passwordVersion = cur.passwordVersion + 1;
  }
  if (!Object.keys(changes).length) return jsonNoStore({ error: "Nothing to change." }, 400);
  const r = await updateRecord("Staff", id, b.expectedVersion!, changes, g.session.name);
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshStaff();
  return jsonNoStore({ ok: true });
}
