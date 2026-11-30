import "server-only";
import { callSheet, sheetConfig } from "./sheet";

/**
 * Login rate limiting: max 5 failed attempts per IP per 15 minutes.
 * Uses the Apps Script cache when the Sheet is connected (shared across all
 * serverless instances) and an in-memory counter as well (per instance).
 */
const MAX = 5;
const WINDOW_S = 15 * 60;
/** Per-username lockout is longer (1 hour), so a short PIN cannot be guessed from many IPs. */
const USER_WINDOW_S = 60 * 60;
const windowFor = (raw: string) => (raw.startsWith("user:") ? USER_WINDOW_S : WINDOW_S);
const mem = new Map<string, { n: number; until: number }>();

async function digest(ip: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ab-login:" + ip));
  return Array.from(new Uint8Array(h)).slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function isBlocked(ip: string) {
  const key = await digest(ip);
  const m = mem.get(key);
  if (m && m.until > Date.now() && m.n >= MAX) return true;
  if (sheetConfig().configured) {
    const r = await callSheet<{ count: number }>("rateCheck", { key }, { timeoutMs: 6000 });
    if (r.ok && r.count >= MAX) return true;
  }
  return false;
}

export async function recordFailure(ip: string) {
  const key = await digest(ip);
  const m = mem.get(key);
  const now = Date.now();
  mem.set(key, m && m.until > now ? { n: m.n + 1, until: m.until } : { n: 1, until: now + windowFor(ip) * 1000 });
  if (sheetConfig().configured) await callSheet("rateFail", { key, windowSeconds: windowFor(ip) }, { timeoutMs: 6000 });
}

export async function resetFailures(ip: string) {
  const key = await digest(ip);
  mem.delete(key);
  if (sheetConfig().configured) await callSheet("rateReset", { key }, { timeoutMs: 6000 });
}

export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}
