import Link from "next/link";
import { scopedLists, assignableFor } from "@/lib/scope-data";
import { getStaffSession as _gss } from "@/lib/admin-guard";

import { CUSTOMER_TAGS, normalizeIndianPhone } from "@/lib/crm";
import { fetchOrders } from "@/lib/admin-data";
import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { inr } from "@/lib/format";
import { AddCustomer } from "@/components/admin/crm/AddCustomer";
import { Badge, Card, Empty, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; tag?: string }> }) {
  const { q = "", tag = "" } = await searchParams;
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Customers" />
        <SetupRequired />
      </>
    );
  const session = (await _gss())!;
  const [{ c, o }, store] = await Promise.all([scopedLists(session), loadStoreForPage()]);
  const stats = new Map<string, { n: number; v: number }>();
  if (o.ok) for (const x of o.orders) {
    const s = stats.get(x.phone) || { n: 0, v: 0 };
    s.n += 1;
    if (x.status !== "Cancelled") s.v += x.total;
    stats.set(x.phone, s);
  }
  const query = q.trim().toLowerCase();
  const phone = normalizeIndianPhone(query);
  const digits = query.replace(/\D/g, "");
  const list = !c.ok
    ? []
    : c.items
        .filter((x) => !tag || (tag === "Repeat" ? (stats.get(x.phone)?.n || 0) >= 2 : x.tags.includes(tag)))
        .filter((x) => !query || x.name.toLowerCase().includes(query) || (phone ? x.phone === phone : digits.length >= 4 && x.phone.includes(digits)))
        .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  return (
    <>
      <PageTitle title="Customers" sub="People who ordered, or whom staff added. Matched by 10-digit mobile number. Website visitors are not tracked." />
      <form className="mb-4 flex gap-2" action="/admin/customers">
        <input name="q" defaultValue={q} placeholder="Search name or phone" className="w-full rounded-lg border border-line/15 bg-ink px-3 py-2.5 text-cream outline-none focus:border-gold" />
        {tag && <input type="hidden" name="tag" value={tag} />}
        <button className="btn-gold-sm">Search</button>
      </form>
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {["", "Repeat", ...CUSTOMER_TAGS].map((t) => (
          <Link key={t || "all"} href={`/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), ...(t ? { tag: t } : {}) })}`}
            className={`rounded-full border px-3 py-1.5 font-semibold ${tag === t ? "border-gold bg-gold text-ink" : "border-line/20 text-cream/80"}`}>
            {t || "All"}
          </Link>
        ))}
      </div>
      <AddCustomer branches={store.branches.filter((b) => b.active && (session.role === "owner" || b.id === session.branchId)).map((b) => ({ id: b.id, name: b.name }))} />
      {!c.ok ? (
        <SheetError error={c.error} />
      ) : !c.items.length ? (
        <Empty title="No customers yet">Customers are created automatically from website orders, or added here by staff.</Empty>
      ) : !list.length ? (
        <Empty title="No customer matches that search" />
      ) : (
        <div className="mt-4 space-y-2">
          {list.slice(0, 200).map((x) => {
            const s = stats.get(x.phone);
            return (
              <Link key={x.phone} href={`/admin/customers/${x.phone}`} className="block">
                <Card className="!p-3 hover:border-gold/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p>{x.name || "No name"}</p>
                      <p className="text-sm text-muted">+91 {x.phone}{x.area ? ` · ${x.area}` : ""}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>{s ? `${s.n} order${s.n > 1 ? "s" : ""} · ${inr(s.v)}` : "No orders yet"}</p>
                      <div className="mt-1 flex flex-wrap justify-end gap-1">
                        {s && s.n >= 2 && <Badge tone="blue">Repeat</Badge>}
                        {x.tags.map((t) => <Badge key={t} tone={t === "VIP" ? "gold" : t === "Complaint" || t === "Do not disturb" ? "red" : "blue"}>{t}</Badge>)}
                        <Badge tone={x.orderUpdatesConsent === "Yes" ? "green" : "muted"}>Updates {x.orderUpdatesConsent}</Badge>
                        <Badge tone={x.marketingConsent === "Yes" ? "green" : "muted"}>Marketing {x.marketingConsent}</Badge>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
