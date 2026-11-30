import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { ProductsEditor } from "@/components/admin/ProductsEditor";
import { getStaffSession } from "@/lib/admin-guard";
import { NoAccess, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";
import { SeedButton } from "@/components/admin/SeedButton";

export default async function ProductsPage() {
  if ((await getStaffSession())?.role !== "owner") return <NoAccess />;
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Products" />
        <SetupRequired />
      </>
    );
  const store = await loadStoreForPage();
  if (store.error) return <SheetError error={store.error} />;
  return (
    <>
      <PageTitle title="Products" sub="Changes go live on the shop within a minute and are used for checkout pricing." />
      {!store.sections.products && <SeedButton what="products" />}
      <ProductsEditor initial={store.products} rev={store.revs?.products ?? 0} seeded={store.sections.products} />
    </>
  );
}
