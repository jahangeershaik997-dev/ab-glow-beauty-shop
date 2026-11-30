import "server-only";
import crypto from "node:crypto";
import { unstable_cache, revalidateTag } from "next/cache";
import { callSheet, sheetConfig } from "./sheet";
import type { Role } from "./auth";

/**
 * Staff accounts.
 * - Owner: username = ADMIN_OWNER_USERNAME (default "owner", case-insensitive), password = ADMIN_PASSWORD
 *   env var (works even if the Sheet is down).
 * - Operators: created by the owner in /admin/staff; scrypt-hashed passwords stored in the Sheet's Staff tab.
 */

export type StaffRecord = {
  id: string;
  username: string;
  name: string;
  role: Role;
  active: boolean;
  passwordHash: string;
  passwordVersion: number;
  /** Operators only: the branch whose records they can see. */
  branchId: string;
  createdAt: string;
  updatedAt: string;
  version: number;
};
export type StaffPublic = Omit<StaffRecord, "passwordHash">;

export const OWNER_ID = "owner";
/** Owner login name, case-insensitive. Set ADMIN_OWNER_USERNAME in Vercel to change it. */
export const OWNER_USERNAME = (process.env.ADMIN_OWNER_USERNAME || "owner").trim().toLowerCase();
export const OWNER_NAME = process.env.ADMIN_OWNER_NAME || process.env.ADMIN_OWNER_USERNAME || "Owner";
export const STAFF_TAG = "staff";

const SCRYPT = { N: 16384, r: 8, p: 1 };

export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(pw, salt, 64, SCRYPT);
  return ["scrypt", salt.toString("base64"), key.toString("base64")].join("$");
}

export function verifyPasswordHash(pw: string, stored: string): boolean {
  const [alg, saltB64, keyB64] = String(stored || "").split("$");
  if (alg !== "scrypt" || !saltB64 || !keyB64) return false;
  const want = Buffer.from(keyB64, "base64");
  if (want.length < 32) return false;
  const got = crypto.scryptSync(pw, Buffer.from(saltB64, "base64"), want.length, SCRYPT);
  return crypto.timingSafeEqual(want, got);
}

/** Dummy hash so unknown usernames take the same time as real ones. */
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString("hex"));

export function passwordProblem(pw: string): string | null {
  if (typeof pw !== "string" || pw.length < 10) return "Password must be at least 10 characters.";
  if (pw.length > 200) return "Password is too long.";
  if (/^(.)\1+$/.test(pw) || /^(password|1234567890|abglow)/i.test(pw)) return "Choose a less guessable password.";
  return null;
}

const toStaff = (r: Record<string, unknown>): StaffRecord => ({
  id: String(r.id || ""),
  username: String(r.username || "").toLowerCase(),
  name: String(r.name || ""),
  role: r.role === "owner" ? "owner" : "operator",
  active: r.active === true || String(r.active).toUpperCase() === "TRUE",
  passwordHash: String(r.passwordHash || ""),
  passwordVersion: Number(r.passwordVersion) || 0,
  branchId: String(r.branchId || ""),
  createdAt: String(r.createdAt || ""),
  updatedAt: String(r.updatedAt || ""),
  version: Number(r.version) || 0,
});

/** Uncached read. Returns null when the Sheet can't be read (callers must fail closed). */
export async function fetchStaff(): Promise<StaffRecord[] | null> {
  if (!sheetConfig().configured) return [];
  const r = await callSheet<{ staff: Record<string, unknown>[] }>("listStaff", {}, { timeoutMs: 10000 });
  if (!r.ok) return null;
  return (r.staff || []).map(toStaff).filter((s) => s.id && s.username);
}

/** Cached 30 s: checked on every operator request so disabled accounts lose access quickly. */
const cachedStaff = unstable_cache(
  async () => {
    const s = await fetchStaff();
    if (s === null) throw new Error("staff unavailable");
    return s;
  },
  ["staff-v1"],
  { revalidate: 30, tags: [STAFF_TAG] },
);

export async function getStaffCached(): Promise<StaffRecord[] | null> {
  try {
    return await cachedStaff();
  } catch {
    return null;
  }
}

export function refreshStaff() {
  revalidateTag(STAFF_TAG);
}

export const publicStaff = (s: StaffRecord): StaffPublic => {
  const { passwordHash: _h, ...rest } = s;
  void _h;
  return rest;
};

/** Staff that work can be assigned to (owner + active operators). */
export async function assignableStaff(): Promise<{ id: string; name: string }[]> {
  const list = (await getStaffCached()) || [];
  return [{ id: OWNER_ID, name: OWNER_NAME }, ...list.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name }))];
}

export type AuthResult =
  | { ok: true; user: { uid: string; role: Role; name: string; pv: number } }
  | { ok: false; error: string; status: number };

export async function authenticate(usernameRaw: string, password: string, ownerPasswordOk: () => Promise<boolean>): Promise<AuthResult> {
  const username = String(usernameRaw || "").trim().toLowerCase();
  const bad = { ok: false as const, error: "Incorrect username or password.", status: 401 };
  if (!username || !password || password.length > 200) return bad;
  if (username === OWNER_USERNAME) {
    return (await ownerPasswordOk()) ? { ok: true, user: { uid: OWNER_ID, role: "owner", name: OWNER_NAME, pv: 0 } } : bad;
  }
  if (!sheetConfig().configured)
    return { ok: false, error: "Staff accounts need the Google Sheet to be connected. Sign in as owner.", status: 503 };
  const staff = await fetchStaff();
  if (staff === null) return { ok: false, error: "Could not check staff accounts right now (Google Sheet unavailable). Try again shortly.", status: 503 };
  const s = staff.find((x) => x.username === username);
  const valid = verifyPasswordHash(password, s?.passwordHash || DUMMY_HASH);
  if (!s || !valid || !s.active) return bad;
  return { ok: true, user: { uid: s.id, role: s.role, name: s.name, pv: s.passwordVersion } };
}
