import "server-only";

/**
 * Server-only client for the Google Apps Script backend (docs/google-sheet-webhook.gs).
 * Every call returns an explicit ok/error result: callers must never report a save
 * as successful unless `ok` is true.
 */

export type SheetResult<T = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; error: string; code?: number; conflict?: boolean; [k: string]: unknown };

export function sheetConfig() {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL || "";
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET || "";
  return { url, secret, configured: !!url && !!secret, urlOnly: !!url && !secret };
}

export async function callSheet<T = Record<string, unknown>>(
  action: string,
  payload: Record<string, unknown> = {},
  opts: { timeoutMs?: number } = {},
): Promise<SheetResult<T>> {
  const { url, secret } = sheetConfig();
  if (!url) return { ok: false, error: "Google Sheet is not connected (GOOGLE_SHEET_WEBHOOK_URL missing).", code: 503 };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, action, secret }),
      redirect: "follow",
      cache: "no-store",
      signal: ctrl.signal,
    });
    const text = await res.text();
    let j: Record<string, unknown>;
    try {
      j = JSON.parse(text);
    } catch {
      return { ok: false, error: `Google Sheet returned an unexpected response (HTTP ${res.status}). Check the web app deployment.`, code: 502 };
    }
    if (j.ok === true || (action === "couponUsed" && typeof j.used === "boolean")) return { ...(j as T), ok: true };
    return { ...j, ok: false, error: String(j.error || "Google Sheet request failed"), code: Number(j.code) || 502 };
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    return { ok: false, error: aborted ? "Google Sheet did not respond in time." : "Could not reach Google Sheet.", code: 504 };
  } finally {
    clearTimeout(t);
  }
}

/** Ask the sheet whether this phone already used the first-order coupon. */
export async function couponUsed(phone: string): Promise<boolean | null> {
  if (!sheetConfig().url) return false;
  const r = await callSheet<{ used: boolean }>("couponUsed", { phone }, { timeoutMs: 8000 });
  return r.ok ? !!r.used : null;
}
