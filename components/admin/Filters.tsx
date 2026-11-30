"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { inputCls, labelCls } from "./ui";

export function Filters({
  branches,
  showStatus = false,
  showSearch = false,
  statuses = [],
}: {
  branches: { id: string; name: string }[];
  showStatus?: boolean;
  showSearch?: boolean;
  statuses?: readonly string[];
}) {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [f, setF] = useState({
    from: sp.get("from") || "",
    to: sp.get("to") || "",
    branch: sp.get("branch") || "",
    status: sp.get("status") || "",
    q: sp.get("q") || "",
  });
  const apply = (next = f) => {
    const p = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && p.set(k, v));
    router.push(`${path}${p.toString() ? "?" + p : ""}`);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-6"
    >
      {showSearch && (
        <label className="col-span-2">
          <span className={labelCls}>Search order ID, name or phone</span>
          <input className={inputCls} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="e.g. AB2611 or 98765" />
        </label>
      )}
      <label>
        <span className={labelCls}>From</span>
        <input type="date" className={inputCls} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
      </label>
      <label>
        <span className={labelCls}>To</span>
        <input type="date" className={inputCls} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
      </label>
      <label>
        <span className={labelCls}>Branch</span>
        <select className={inputCls} value={f.branch} onChange={(e) => setF({ ...f, branch: e.target.value })}>
          <option value="">All branches</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          <option value="_unassigned">To confirm (no branch)</option>
        </select>
      </label>
      {showStatus && (
        <label>
          <span className={labelCls}>Status</span>
          <select className={inputCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            <option value="">All</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      )}
      <div className="col-span-2 flex items-end gap-2 md:col-span-1">
        <button className="btn-gold-sm w-full">Apply</button>
        <button
          type="button"
          className="min-h-[40px] rounded-full border border-white/15 px-3 text-sm text-cream/70"
          onClick={() => {
            const empty = { from: "", to: "", branch: "", status: "", q: "" };
            setF(empty);
            apply(empty);
          }}
        >
          Clear
        </button>
      </div>
    </form>
  );
}
