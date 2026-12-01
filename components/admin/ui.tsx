import Link from "next/link";

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">AB Glow CRM</p>
        <h1 className="font-serif text-3xl text-cream md:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line/10 bg-ink2 p-4 shadow-[0_1px_0_rgba(201,162,75,0.15)_inset] md:p-5 ${className}`}>{children}</div>;
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="border-l-2 border-l-gold/70">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-cream">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Card className="text-center">
      <p className="font-serif text-xl text-cream">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</div>}
    </Card>
  );
}

export function SetupRequired({ what = "storage" }: { what?: "storage" | "error"; error?: string }) {
  return (
    <Card className="border-gold/40">
      <p className="eyebrow">Setup required</p>
      <h2 className="mt-2 font-serif text-2xl text-cream">Google Sheet storage is not connected</h2>
      <p className="mt-2 text-sm text-cream/80">
        Orders, products, branches and settings are stored in your Google Sheet. Until it is connected, the dashboard has no
        records to show and cannot save changes. The shop keeps working with the built-in product list.
      </p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-cream/80">
        <li>Follow the steps at the top of <code className="text-gold">docs/google-sheet-webhook.gs</code> in the repository.</li>
        <li>
          In Vercel, set <code className="text-gold">GOOGLE_SHEET_WEBHOOK_URL</code> and <code className="text-gold">GOOGLE_SHEET_WEBHOOK_SECRET</code>, then redeploy.
        </li>
      </ol>
      {what === "storage" && null}
    </Card>
  );
}

export function SheetError({ error }: { error: string }) {
  return (
    <Card className="border-red-400/40">
      <p className="text-sm font-medium text-red-700">Could not load data from Google Sheet</p>
      <p className="mt-1 text-sm text-cream/75">{error}</p>
      <p className="mt-2 text-xs text-muted">Nothing shown here is a guess: reload in a minute, or check the Apps Script deployment.</p>
    </Card>
  );
}

export function Badge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "gold" | "green" | "red" | "blue" }) {
  const c = {
    muted: "border-line/15 text-cream/70",
    gold: "border-gold/50 text-gold",
    green: "border-emerald-400/40 text-emerald-700",
    red: "border-red-400/40 text-red-700",
    blue: "border-sky-400/40 text-blue-700",
  }[tone];
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${c}`}>{children}</span>;
}

export const statusTone = (s: string) =>
  s === "Delivered" || s === "Collected" ? "green" : s === "Cancelled" ? "red" : s === "New" ? "gold" : "blue";

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-gold underline-offset-2 hover:underline">
      {children}
    </Link>
  );
}

export const inputCls =
  "w-full rounded-lg border border-line/15 bg-ink px-3 py-2.5 text-[15px] text-cream outline-none placeholder:text-muted focus:border-gold";
export const labelCls = "block text-xs text-muted";

export function NoAccess() {
  return (
    <Card className="border-gold/40">
      <p className="font-serif text-2xl text-cream">Owner only</p>
      <p className="mt-2 text-sm text-cream/75">This section is available to the owner account. Ask the owner if you need a change here.</p>
    </Card>
  );
}
