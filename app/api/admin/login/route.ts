import { NextResponse } from "next/server";
import { COOKIE_NAME, authConfig, checkPassword, cookieOptions, createSession, sameOrigin } from "@/lib/auth";
import { clientIp, isBlocked, recordFailure, resetFailures } from "@/lib/rate-limit";
import { authenticate } from "@/lib/staff";

const H = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const cfg = authConfig();
  if (!cfg.ok) return NextResponse.json({ error: "Admin login is not set up.", setup: cfg.problems }, { status: 503, headers: H });
  if (!sameOrigin(req)) return NextResponse.json({ error: "Security check failed." }, { status: 403, headers: H });
  const body = (await req.json().catch(() => ({}))) as { username?: string; password?: string };
  const username = String(body.username || "").trim().toLowerCase().slice(0, 40);
  // Limit per IP and per username, so one attacker can't lock everyone out or spread guesses.
  const keys = [clientIp(req), `user:${username}`];
  for (const k of keys)
    if (await isBlocked(k)) return NextResponse.json({ error: "Too many attempts. This login is locked for up to 1 hour." }, { status: 429, headers: H });

  const r = await authenticate(username, String(body.password || ""), () => checkPassword(String(body.password || "")));
  if (!r.ok) {
    if (r.status === 401) {
      for (const k of keys) await recordFailure(k);
      await new Promise((res) => setTimeout(res, 400));
    }
    return NextResponse.json({ error: r.error }, { status: r.status, headers: H });
  }
  for (const k of keys) await resetFailures(k);
  const { token } = await createSession(r.user);
  const res = NextResponse.json({ ok: true, role: r.user.role, name: r.user.name }, { headers: H });
  res.cookies.set(COOKIE_NAME, token, cookieOptions());
  return res;
}
