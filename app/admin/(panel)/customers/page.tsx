import { fetchLeads, fetchOrders } from "@/lib/admin-data";
import { customersFromOrders } from "@/lib/admin-reports";
import { sheetConfig } from "@/lib/sheet";
import { inr } from "@/lib/format";
import { Badge, Card, Empty, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

const day = (t: string) => (t ? new Date(t).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" }) : "—");

export default async function CustomersPage() {
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Customers & leads" />
        <SetupRequired />
      </>
    );
  const [o, l] = await Promise.all([fetchOrders(), fetchLeads()]);
  const customers = o.ok ? customersFromOrders(o.orders) : [];
  return (
    <>
      <PageTitle title="Customers & leads" sub="Customers are people who placed an order. Leads are people who submitted the ₹100-off form. Anonymous visitors are not identified.">
        <div className="flex gap-2">
          <a className="btn-outline min-h-[40px] px-4 text-sm" href="/api/admin/export?type=customers">Customers CSV</a>
          <a className="btn-outline min-h-[40px] px-4 text-sm" href="/api/admin/export?type=leads">Leads CSV</a>
        </div>
      </PageTitle>
      <Card className="mb-6 text-sm text-cream/80">
        Messages are never sent automatically. Contact only people with WhatsApp consent &ldquo;Yes&rdquo;, and honour opt-out requests.
      </Card>

      <h2 className="mb-3 font-serif text-2xl">Customers ({customers.length})</h2>
      {!o.ok ? (
        <SheetError error={o.error} />
      ) : !customers.length ? (
        <Empty title="No customers yet">Customers appear here after their first order.</Empty>
      ) : (
        <div className="space-y-2">
          {customers.map((c) => (
            <Card key={c.phone} className="flex flex-wrap items-center justify-between gap-2 !p-3">
              <div>
                <p>{c.name}</p>
                <p className="text-sm text-muted">+91 {c.phone}{c.areas.length ? ` · ${c.areas.join(", ")}` : ""}</p>
              </div>
              <div className="text-right text-sm">
                <p>{c.orders} order{c.orders > 1 ? "s" : ""} · {inr(c.value)}</p>
                <p className="text-xs text-muted">Last {day(c.lastOrder)}</p>
              </div>
              <Badge tone={c.consent ? "green" : "muted"}>WhatsApp consent: {c.consent ? "Yes" : "No"}</Badge>
            </Card>
          ))}
        </div>
      )}

      <h2 className="mb-3 mt-10 font-serif text-2xl">Leads {l.ok ? `(${l.leads.length})` : ""}</h2>
      {!l.ok ? (
        <SheetError error={l.error} />
      ) : !l.leads.length ? (
        <Empty title="No leads yet">Numbers submitted through the first-order popup appear here.</Empty>
      ) : (
        <div className="space-y-2">
          {l.leads.map((x, i) => (
            <Card key={i} className="flex flex-wrap items-center justify-between gap-2 !p-3 text-sm">
              <span>+91 {x.phone}</span>
              <span className="text-muted">{day(x.createdAt)} · {x.source || "direct"}</span>
              <Badge tone={x.whatsappConsent ? "green" : "muted"}>Consent: {x.whatsappConsent ? "Yes" : "No"}</Badge>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
