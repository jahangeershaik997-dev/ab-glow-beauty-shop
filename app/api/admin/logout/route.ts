import { NextResponse } from "next/server";
import { COOKIE_NAME, cookieOptions } from "@/lib/auth";
import { requireAdmin } from "@/lib/admin-guard";

export async function POST(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", cookieOptions(0));
  return res;
}
