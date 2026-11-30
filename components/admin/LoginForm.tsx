"use client";

import { useState } from "react";

export function LoginForm() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-6 rounded-xl border border-white/10 bg-ink2 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr("");
        try {
          const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok) {
            window.location.href = "/admin";
            return;
          }
          setErr(j.error || "Sign in failed.");
        } catch {
          setErr("Network error. Try again.");
        }
        setBusy(false);
      }}
    >
      <label className="block text-sm text-cream/80" htmlFor="pw">Owner password</label>
      <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className="field mt-2" required />
      {err && <p className="mt-3 text-sm text-red-300" role="alert">{err}</p>}
      <button className="btn-gold mt-5 w-full" disabled={busy || !pw}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
