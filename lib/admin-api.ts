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

/** Turn a Sheet result into an honest HTTP response. */
export function sheetFailure(r: SheetResult) {
  if (r.ok) return null;
  if (r.conflict) return jsonNoStore({ error: r.error, conflict: true, current: (r as Record<string, unknown>).order ?? null }, 409);
  return jsonNoStore({ error: `Not saved: ${r.error}` }, r.code && r.code >= 400 && r.code < 600 ? r.code : 502);
}
