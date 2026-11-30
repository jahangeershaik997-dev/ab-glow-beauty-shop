import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME, authConfig, safeEqual, sameOrigin, verifySession, type Role, type Session } from "./auth";
import { OWNER_ID, getStaffCached } from "./staff";

export const noStore = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow" };

/**
 * Checks the signed session AND that the account is still allowed:
 * operators must exist, be active and have the same password version, so
 * disabling an account or resetting its password ends sessions within ~30 s.
 * Fails closed if the staff list can't be read.
 */
async function checkLive(session: Session | null): Promise<Session | null> {
  if (!session) return null;
  if (session.uid === OWNER_ID) return session.role === "owner" ? { ...session, branchId: undefined } : null;
  const staff = await getStaffCached();
  if (!staff) return null;
  const s = staff.find((x) => x.id === session.uid);
  if (!s || !s.active || s.passwordVersion !== session.pv) return null;
  return { ...session, role: s.role, name: s.name, branchId: s.branchId };
}

/** For server components. */
export async function getStaffSession(): Promise<Session | null> {
  if (!authConfig().ok) return null;
  const c = await cookies();
  return checkLive(await verifySession(c.get(COOKIE_NAME)?.value));
}

export const getAdminSession = getStaffSession;

/**
 * Every /api/admin route calls this (middleware is only a first gate).
 * `roles` limits who may call it. Mutations also need same-origin + CSRF token.
 */
export async function requireStaff(
  req: Request,
  roles: Role[] = ["owner", "operator"],
): Promise<{ session: Session } | { error: NextResponse }> {
  const cfg = authConfig();
  if (!cfg.ok) return { error: NextResponse.json({ error: "Admin login is not set up.", setup: cfg.problems }, { status: 503, headers: noStore }) };
  const session = await getStaffSession();
  if (!session) return { error: NextResponse.json({ error: "Not signed in." }, { status: 401, headers: noStore }) };
  if (!roles.includes(session.role))
    return { error: NextResponse.json({ error: "Your account does not have permission for this." }, { status: 403, headers: noStore }) };
  if (req.method !== "GET" && req.method !== "HEAD") {
    const token = req.headers.get("x-csrf-token") || "";
    if (!sameOrigin(req) || !token || !(await safeEqual(token, session.csrf)))
      return { error: NextResponse.json({ error: "Security check failed. Reload the page and try again." }, { status: 403, headers: noStore }) };
  }
  return { session };
}

/** Owner-only. */
export const requireAdmin = (req: Request) => requireStaff(req, ["owner"]);
