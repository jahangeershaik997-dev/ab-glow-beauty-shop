"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminApi } from "./AdminContext";
import { Card } from "./ui";

/** Copies code defaults into empty Sheet tabs (never overwrites existing data). */
export function SeedButton({ what }: { what: string }) {
  const api = useAdminApi();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Card className="mb-4 border-gold/40">
      <p className="text-sm text-cream/85">
        The Google Sheet has no {what} yet, so the shop is using the built-in defaults shown below. Copy them into the Sheet to
        make them editable. Tabs that already have data are not touched.
      </p>
      <button
        className="btn-gold-sm mt-3"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await api<{ copied: string[] }>("/api/admin/seed", "POST", {});
          setBusy(false);
          if (r.ok) {
            setMsg(`Copied into the Sheet: ${r.data.copied.join(", ") || "nothing needed"}.`);
            router.refresh();
          } else setMsg(r.error);
        }}
      >
        {busy ? "Copying…" : "Copy defaults into the Sheet"}
      </button>
      {msg && <p className="mt-2 text-sm text-cream/80" role="status">{msg}</p>}
    </Card>
  );
}
