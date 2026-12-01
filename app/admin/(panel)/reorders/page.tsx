import Link from "next/link";
import { getStaffSession } from "@/lib/admin-guard";
import { scopedLists } from "@/lib/scope-data";
import { sheetConfig } from "@/lib/sheet";
import { site } from "@/config/site";
import { reorderList, reorderMessage, REORDER_FROM_DAYS, REORDER_UNTIL_DAYS, type ReorderRow } from "@/lib/reorders";
import { Badge, Card, Empty, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const shopUrl = /abglow\.shop/.test(site.url) ? "https://ab-glow-beauty-shop.vercel.app" : site.url;

function Rows({ rows }: { rows: ReorderRow[] }) {
  return (
    <ul className="divide-y divide-line/10 overflow-hidden rounded-2xl border border-line/10 bg-ink2">
      {rows.map((r) => (
        <li key={r.phone} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-royal/10 text-sm font-semibold text-royal">{(r.name || "?").slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0 flex-1">
            <Link href={`/admin/customers/${r.phone}`} className="block truncate text-sm font-medium text-cream">{r.name || r.phone}</Link>
            <span className="block truncate text-xs text-muted">
              {r.days} days ago · {r.items || "order"} · {r.orders} order{r.orders === 1 ? "" : "s"} · <Link className="underline" href={`/admin/orders/${encodeURIComponent(r.lastOrderId)}`}>{r.lastOrderId}</Link>
            </span>
          </span>
          {r.canMessage ? (
            <a
              className="btn-gold-sm"
              target="_blank"
              rel="noopener"
              href={`https://wa.me/91${r.phone}?text=${encodeURIComponent(reorderMessage(r, shopUrl))}`}
            >
              WhatsApp reminder
            </a>
          ) : (
            <Badge>No offers consent</Badge>
          )}
        </li>
      ))}
    </ul>
  );
}

export default async function ReordersPage() {
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Reorder reminders" />
        <SetupRequired />
      </>
    );
  const session = (await getStaffSession())!;
  const { o, c } = await scopedLists(session);
  if (!o.ok || !c.ok) return <SheetError error={(!o.ok && o.error) || (!c.ok && c.error) || "Could not load data"} />;
  const rows = reorderList(o.orders, c.items);
  const due = rows.filter((r) => !r.lapsed);
  const lapsed = rows.filter((r) => r.lapsed);
  return (
    <>
      <PageTitle
        title="Reorder reminders"
        sub={`Customers whose last order was ${REORDER_FROM_DAYS}–${REORDER_UNTIL_DAYS} days ago are likely running low. Nothing is sent automatically: tap to open WhatsApp with a prepared message.`}
      />
      <Card className="mb-4">
        <p className="text-sm text-cream/85">
          Reminders are offers, so the button appears only for customers who ticked <strong>&ldquo;send me offers on WhatsApp&rdquo;</strong>. For others, wait for them to message you.
        </p>
      </Card>
      <h2 className="mb-2 mt-2 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Due now ({due.length})</h2>
      {due.length ? <Rows rows={due} /> : <Empty title="No one is due right now">Customers appear here about a month after their last order.</Empty>}
      {lapsed.length > 0 && (
        <>
          <h2 className="mb-2 mt-6 px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Not ordered for over {REORDER_UNTIL_DAYS} days ({lapsed.length})</h2>
          <Rows rows={lapsed} />
        </>
      )}
    </>
  );
}
