"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Branch } from "@/data/branches";
import { useAdminApi } from "./AdminContext";
import { Card, inputCls } from "./ui";

export function CoverageEditor({
  initial,
  branches,
  rev: r0,
  canSave,
}: {
  initial: { pincode: string; branchId: string }[];
  branches: Branch[];
  rev: number;
  canSave: boolean;
}) {
  const api = useAdminApi();
  const router = useRouter();
  const [rows, setRows] = useState(initial.sort((a, b) => a.pincode.localeCompare(b.pincode)));
  const [rev, setRev] = useState(r0);
  const [pin, setPin] = useState("");
  const [bid, setBid] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const name = (id: string) => branches.find((b) => b.id === id)?.name || id;

  return (
    <Card>
      <div className="flex flex-wrap gap-2">
        <input className={`${inputCls} w-36`} inputMode="numeric" maxLength={6} placeholder="Pincode" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
        <select className={`${inputCls} w-48`} value={bid} onChange={(e) => setBid(e.target.value)}>
          <option value="">Serving branch</option>
          {branches.filter((b) => b.active).map((b) => <option key={b.id} value={b.id}>{b.name} ({b.city})</option>)}
        </select>
        <button
          type="button"
          className="btn-gold-sm"
          disabled={pin.length !== 6 || !bid}
          onClick={() => {
            setRows((r) => [...r.filter((x) => x.pincode !== pin), { pincode: pin, branchId: bid }].sort((a, b) => a.pincode.localeCompare(b.pincode)));
            setPin("");
            setDirty(true);
          }}
        >
          Add / update
        </button>
      </div>
      {rows.length ? (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li key={r.pincode} className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-sm">
              <span><span className="font-mono">{r.pincode}</span> → {name(r.branchId)}</span>
              <button className="text-xs text-muted underline" onClick={() => { setRows((x) => x.filter((y) => y.pincode !== r.pincode)); setDirty(true); }}>Remove</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted">No pincodes mapped yet. Customers will be asked to contact you.</p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          className="btn-gold-sm"
          disabled={!canSave || busy || !dirty}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            const res = await api<{ rev: number; count: number }>("/api/admin/coverage", "PUT", { items: rows, expectedRev: rev });
            setBusy(false);
            if (res.ok) {
              setRev(res.data.rev);
              setDirty(false);
              setMsg({ ok: true, text: `Saved ${res.data.count} pincodes.` });
              router.refresh();
            } else setMsg({ ok: false, text: res.error });
          }}
        >
          {busy ? "Saving…" : "Save coverage"}
        </button>
        {dirty && !busy && <span className="text-xs text-gold">Unsaved changes</span>}
        {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.text}</span>}
      </div>
    </Card>
  );
}
