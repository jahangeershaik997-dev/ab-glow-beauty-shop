import { NextResponse } from "next/server";
import { COOKIE_NAME, authConfig, checkPassword, cookieOptions, createSession, sameOrigin } from "@/lib/auth";
import { clientIp, isBlocked, recordFailure, resetFailures } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const cfg = authConfig();
  if (!cfg.ok) return NextResponse.json({ error: "Admin login is not set up.", setup: cfg.problems }, { status: 503 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "Security check failed." }, { status: 403 });
  const ip = clientIp(req);
  if (await isBlocked(ip))
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  if (!(await checkPassword(String(body.password || "")))) {
    await recordFailure(ip);
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }
  await resetFailures(ip);
  const { token } = await createSession();
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(COOKIE_NAME, token, cookieOptions());
  return res;
}
