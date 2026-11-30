/**
 * Owner authentication. Edge- and Node-compatible (Web Crypto only), so the same
 * code runs in middleware and in route handlers.
 *
 * - Password: ADMIN_PASSWORD (server env var, never sent to the browser).
 * - Session: httpOnly, Secure, SameSite=Strict cookie holding
 *   base64url(payload).HMAC-SHA256(ADMIN_SESSION_SECRET). Expires after 12 h.
 * - CSRF: each session carries a random token; every state-changing admin request
 *   must send it in the X-CSRF-Token header AND come from our own Origin.
 */

export const SESSION_TTL_S = 12 * 60 * 60;
export const COOKIE_NAME = process.env.NODE_ENV === "production" ? "__Host-ab_admin" : "ab_admin";

export type Role = "owner" | "operator";
/** uid "owner" = the env-configured owner; otherwise a Staff id from the Sheet. pv = password version. */
/** branchId: for operators, the one branch they may see (set live from the Staff tab, never trusted from the cookie). */
export type Session = { iat: number; exp: number; csrf: string; sid: string; uid: string; role: Role; name: string; pv: number; branchId?: string };

const enc = new TextEncoder();

export function authConfig() {
  const password = process.env.ADMIN_PASSWORD || "";
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const problems: string[] = [];
  if (!password) problems.push("ADMIN_PASSWORD is not set");
  // Either a 12+ character password, or a PIN of at least 6 digits (logins are locked for
  // 1 hour after 5 wrong attempts, see lib/rate-limit.ts).
  else if (!/^\d{6,}$/.test(password) && password.length < 12)
    problems.push("ADMIN_PASSWORD must be a PIN of at least 6 digits, or a password of at least 12 characters");
  if (!secret) problems.push("ADMIN_SESSION_SECRET is not set");
  else if (secret.length < 32) problems.push("ADMIN_SESSION_SECRET must be at least 32 characters");
  return { ok: problems.length === 0, problems };
}

function b64url(bytes: Uint8Array) {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function randomToken(n = 24) {
  return b64url(crypto.getRandomValues(new Uint8Array(n)));
}

async function hmac(data: string, key: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

/** Constant-time comparison of two strings (via HMAC so lengths don't leak). */
export async function safeEqual(a: string, b: string) {
  const key = randomToken();
  const [x, y] = await Promise.all([hmac(a, key), hmac(b, key)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function checkPassword(input: string) {
  const pw = process.env.ADMIN_PASSWORD || "";
  if (!pw || typeof input !== "string" || input.length > 200) return false;
  return safeEqual(input, pw);
}

export async function createSession(user: { uid: string; role: Role; name: string; pv: number }): Promise<{ token: string; session: Session }> {
  const now = Math.floor(Date.now() / 1000);
  const session: Session = { iat: now, exp: now + SESSION_TTL_S, csrf: randomToken(), sid: randomToken(12), ...user };
  const body = b64url(enc.encode(JSON.stringify(session)));
  const sig = b64url(await hmac(body, process.env.ADMIN_SESSION_SECRET || ""));
  return { token: `${body}.${sig}`, session };
}

export async function verifySession(token: string | undefined | null): Promise<Session | null> {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  if (!token || !secret || secret.length < 32) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = b64url(await hmac(body, secret));
  if (!(await safeEqual(sig, expected))) return null;
  try {
    const s = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Session;
    if (!s.exp || s.exp < Math.floor(Date.now() / 1000) || !s.csrf || !s.uid || (s.role !== "owner" && s.role !== "operator")) return null;
    return s;
  } catch {
    return null;
  }
}

export function cookieOptions(maxAge = SESSION_TTL_S) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}

/** Same-origin check for state-changing requests. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
