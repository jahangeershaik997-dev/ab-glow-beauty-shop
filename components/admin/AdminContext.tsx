"use client";

import { createContext, useCallback, useContext } from "react";

type Ctx = { csrf: string; role: "owner" | "operator"; name: string; uid: string };
const C = createContext<Ctx | null>(null);

export function AdminProvider({ value, children }: { value: Ctx; children: React.ReactNode }) {
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useAdmin() {
  const c = useContext(C);
  if (!c) throw new Error("useAdmin outside AdminProvider");
  return c;
}

export type ApiResult<T = Record<string, unknown>> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: string; data: Record<string, unknown> };

/** fetch() for admin APIs: sends the CSRF token and never pretends a failed save succeeded. */
export function useAdminApi() {
  const c = useContext(C);
  return useCallback(
    async <T,>(url: string, method: string, body?: unknown): Promise<ApiResult<T>> => {
      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json", "X-CSRF-Token": c?.csrf || "" },
          body: body === undefined ? undefined : JSON.stringify(body),
          credentials: "same-origin",
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          window.location.href = "/admin/login";
          return { ok: false, status: 401, error: "Signed out. Please sign in again.", data };
        }
        if (!res.ok || !data.ok) return { ok: false, status: res.status, error: data.error || `Request failed (HTTP ${res.status}). Nothing was saved.`, data };
        return { ok: true, status: res.status, data: data as T };
      } catch {
        return { ok: false, status: 0, error: "Network error. Nothing was saved. Check your connection and try again.", data: {} };
      }
    },
    [c?.csrf],
  );
}

/** Asia/Kolkata display helpers (client side). */
export const fmtIST = (iso: string, withTime = true) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) })
    : "—";

/** ISO → value for <input type="datetime-local"> in IST. */
export function isoToIstLocal(iso: string) {
  if (!iso) return "";
  const d = new Date(Date.parse(iso) + 330 * 60000);
  return d.toISOString().slice(0, 16);
}
