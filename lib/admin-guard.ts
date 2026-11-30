import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME, authConfig, safeEqual, sameOrigin, verifySession, type Session } from "./auth";

/** For server components: the current admin session or null. */
export async function getAdminSession(): Promise<Session | null> {
  if (!authConfig().ok) return null;
  const c = await cookies();
  return verifySession(c.get(COOKIE_NAME)?.value);
}

/**
 * Every /api/admin route calls this (in addition to middleware).
 * Mutations (non-GET) also require same-origin + matching CSRF token.
 */
export async function requireAdmin(req: Request): Promise<{ session: Session } | { error: NextResponse }> {
  const cfg = authConfig();
  if (!cfg.ok) return { error: NextResponse.json({ error: "Admin login is not set up.", setup: cfg.problems }, { status: 503 }) };
  const session = await getAdminSession();
  if (!session) return { error: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  if (req.method !== "GET" && req.method !== "HEAD") {
    const token = req.headers.get("x-csrf-token") || "";
    if (!sameOrigin(req) || !token || !(await safeEqual(token, session.csrf)))
      return { error: NextResponse.json({ error: "Security check failed. Reload the page and try again." }, { status: 403 }) };
  }
  return { session };
}

export const noStore = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow" };
