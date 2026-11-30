"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "../AdminContext";
import { Badge, Card, inputCls, labelCls } from "../ui";

type S = { id: string; username: string; name: string; role: string; active: boolean; version: number; createdAt: string };

export function StaffManager({ initial }: { initial: S[] }) {
  const api = useAdminApi();
  const router = useRouter();
  const [f, setF] = useState({ name: "", username: "", password: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState<Record<string, string>>({});

  async function patch(s: S, body: Record<string, unknown>, label: string) {
    setBusy(true);
    setMsg(null);
    const r = await api(`/api/admin/staff/${s.id}`, "PATCH", { expectedVersion: s.version, ...body });
    setBusy(false);
    setMsg(r.ok ? { ok: true, t: `${s.name}: ${label}.` } : { ok: false, t: r.error });
    if (r.ok) router.refresh();
    return r.ok;
  }

  return (
    <div className="space-y-4">
      {initial.map((s) => (
        <Card key={s.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              <strong>{s.name}</strong> · <code className="text-gold">{s.username}</code> · Operator
            </p>
            <Badge tone={s.active ? "green" : "red"}>{s.active ? "Active" : "Disabled"}</Badge>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button className="rounded-full border border-white/15 px-3.5 py-2 text-sm" disabled={busy} onClick={() => patch(s, { active: !s.active }, s.active ? "disabled (signed out within 30 seconds)" : "enabled")}>
              {s.active ? "Disable" : "Enable"}
            </button>
            <input
              type="password"
              autoComplete="new-password"
              className={`${inputCls} w-56`}
              placeholder="New password (10+ chars)"
              value={reset[s.id] || ""}
              onChange={(e) => setReset({ ...reset, [s.id]: e.target.value })}
            />
            <button
              className="btn-gold-sm"
              disabled={busy || !(reset[s.id] || "").length}
              onClick={async () => {
                if (await patch(s, { password: reset[s.id] }, "password reset (old sessions end within 30 seconds)")) setReset({ ...reset, [s.id]: "" });
              }}
            >
              Reset password
            </button>
          </div>
        </Card>
      ))}
      {!initial.length && <p className="text-sm text-muted">No operator accounts yet.</p>}

      <Card>
        <p className="text-sm font-medium">Add operator</p>
        <form
          className="mt-3 grid gap-3 sm:grid-cols-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMsg(null);
            const r = await api("/api/admin/staff", "POST", f);
            setBusy(false);
            if (r.ok) {
              setMsg({ ok: true, t: `Account created for ${f.name}. Share the username and password with them in person or by phone, not over WhatsApp.` });
              setF({ name: "", username: "", password: "" });
              router.refresh();
            } else setMsg({ ok: false, t: r.error });
          }}
        >
          <label><span className={labelCls}>Name</span><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
          <label><span className={labelCls}>Username</span><input className={inputCls} autoCapitalize="none" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase() })} required /></label>
          <label><span className={labelCls}>Password (10+ characters)</span><input type="password" autoComplete="new-password" className={inputCls} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></label>
          <div className="sm:col-span-3"><button className="btn-gold-sm" disabled={busy}>{busy ? "Saving…" : "Create operator"}</button></div>
        </form>
        <p className="mt-3 text-xs text-muted">Operators can manage customers, enquiries, orders and follow-ups. They cannot change products, prices, branches, delivery settings, reports, exports or staff.</p>
      </Card>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.t}</p>}
    </div>
  );
}
