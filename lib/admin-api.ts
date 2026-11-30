import "server-only";
import { NextResponse } from "next/server";
import { noStore } from "./admin-guard";
import { sheetConfig, type SheetResult } from "./sheet";

export const jsonNoStore = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

export function storageMissing() {
  if (sheetConfig().configured) return null;
  return jsonNoStore(
    { error: "Storage is not connected. Set GOOGLE_SHEET_WEBHOOK_URL and GOOGLE_SHEET_WEBHOOK_SECRET in Vercel, then redeploy. Nothing was saved." },
    503,
  );
}

/** Turn a Sheet result into an honest HTTP response (null when it succeeded). */
export function sheetFailure(r: SheetResult) {
  if (r.ok) return null;
  const rec = r as Record<string, unknown>;
  if (r.conflict) return jsonNoStore({ error: r.error, conflict: true, current: rec.record ?? rec.order ?? null }, 409);
  if (r.code === 409) return jsonNoStore({ error: r.error, existing: rec.existing ?? null }, 409);
  if (r.code === 404) return jsonNoStore({ error: r.error }, 404);
  return jsonNoStore({ error: `Not saved: ${r.error}` }, r.code && r.code >= 400 && r.code < 600 ? r.code : 502);
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  const t = await req.text().catch(() => "");
  if (!t || t.length > 50_000) return null;
  try {
    const j = JSON.parse(t);
    return j && typeof j === "object" ? (j as T) : null;
  } catch {
    return null;
  }
}
