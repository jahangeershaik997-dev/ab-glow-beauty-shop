"use client";

import { createContext, useCallback, useContext } from "react";

const Ctx = createContext<{ csrf: string } | null>(null);

export function AdminProvider({ csrf, children }: { csrf: string; children: React.ReactNode }) {
  return <Ctx.Provider value={{ csrf }}>{children}</Ctx.Provider>;
}

export type ApiResult<T = Record<string, unknown>> = { ok: true; status: number; data: T } | { ok: false; status: number; error: string; data: Record<string, unknown> };

/** fetch() for admin APIs: sends the CSRF token and never pretends a failed save succeeded. */
export function useAdminApi() {
  const c = useContext(Ctx);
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
