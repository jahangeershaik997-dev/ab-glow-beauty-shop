"use client";

import { useState } from "react";

export function LoginForm() {
  const [username, setUsername] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="theme-light mt-6 rounded-2xl border border-line/10 bg-ink2 p-5 text-cream shadow-2xl"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr("");
        try {
          const r = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password: pw }),
          });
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
      <label className="block text-sm text-cream/80" htmlFor="user">Username</label>
      <input
        id="user"
        autoComplete="username"
        autoCapitalize="none"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        className="field mt-2"
        required
      />
      <label className="mt-4 block text-sm text-cream/80" htmlFor="pw">Password</label>
      <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className="field mt-2" required />
      {err && <p className="mt-3 text-sm text-red-700" role="alert">{err}</p>}
      <button className="btn-gold mt-5 w-full" disabled={busy || !pw || !username}>{busy ? "Signing in…" : "Sign in"}</button>
      <p className="mt-4 text-xs text-muted">Staff accounts are created by the owner. There is no sign-up.</p>
    </form>
  );
}
