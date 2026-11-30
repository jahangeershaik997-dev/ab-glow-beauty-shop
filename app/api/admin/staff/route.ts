import { requireStaff } from "@/lib/admin-guard";
import { jsonNoStore, readJson, sheetFailure, storageMissing } from "@/lib/admin-api";
import { createRecord, newId } from "@/lib/crm";
import { loadStoreFresh } from "@/lib/store";
import { OWNER_USERNAME, fetchStaff, hashPassword, passwordProblem, publicStaff, refreshStaff } from "@/lib/staff";

const MAX_OPERATORS = 10; // one per branch (7) plus spares

/** Owner only: list staff accounts (password hashes never leave the server). */
export async function GET(req: Request) {
  const g = await requireStaff(req, ["owner"]);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const staff = await fetchStaff();
  if (!staff) return jsonNoStore({ error: "Could not read staff accounts from the Google Sheet." }, 502);
  return jsonNoStore({ ok: true, staff: staff.map(publicStaff) });
}

/** Owner only: create an operator account. There is no public registration. */
export async function POST(req: Request) {
  const g = await requireStaff(req, ["owner"]);
  if ("error" in g) return g.error;
  const miss = storageMissing();
  if (miss) return miss;
  const b = await readJson<{ username?: string; name?: string; password?: string; branchId?: string }>(req);
  const username = String(b?.username || "").trim().toLowerCase();
  const name = String(b?.name || "").trim().slice(0, 60);
  if (!/^[a-z][a-z0-9._-]{2,29}$/.test(username) || username === "owner" || username === OWNER_USERNAME)
    return jsonNoStore({ error: "Username: 3–30 lowercase letters/numbers, starting with a letter (not the owner's username)." }, 400);
  if (name.length < 2) return jsonNoStore({ error: "Enter the staff member's name." }, 400);
  const store = await loadStoreFresh();
  const branchId = String(b?.branchId || "");
  if (!(store.branches.some((x) => x.id === branchId && x.active) || store.pickupPoints.some((x) => x.id === branchId))) return jsonNoStore({ error: "Choose the branch this login belongs to." }, 400);
  const pwErr = passwordProblem(String(b?.password || ""));
  if (pwErr) return jsonNoStore({ error: pwErr }, 400);
  const staff = await fetchStaff();
  if (!staff) return jsonNoStore({ error: "Not saved: could not read staff accounts." }, 502);
  if (staff.filter((s) => s.role === "operator").length >= MAX_OPERATORS)
    return jsonNoStore({ error: `Up to ${MAX_OPERATORS} operator accounts are allowed. Disable or reuse an existing one.` }, 400);
  const r = await createRecord(
    "Staff",
    { id: newId("STF"), username, name, role: "operator", branchId, active: true, passwordHash: hashPassword(String(b!.password)), passwordVersion: 1 },
    g.session.name,
  );
  const fail = sheetFailure(r);
  if (fail) return fail;
  refreshStaff();
  // An older Apps Script has no branchId column and would silently drop it.
  const after = await fetchStaff();
  const created = after?.find((s) => s.username === username);
  if (created && created.branchId !== branchId)
    return jsonNoStore(
      { error: "The login was created but its branch could not be saved: update the Apps Script to the latest version (Deploy → Manage deployments → New version), then set the branch on the Staff page. Until then this login sees nothing." },
      409,
    );
  return jsonNoStore({ ok: true });
}
