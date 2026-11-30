import { sheetConfig } from "@/lib/sheet";
import { loadStoreForPage } from "@/lib/store";
import { BranchesEditor } from "@/components/admin/BranchesEditor";
import { CoverageEditor } from "@/components/admin/CoverageEditor";
import { SettingsEditor } from "@/components/admin/SettingsEditor";
import { DeliveryCheckTool } from "@/components/admin/DeliveryCheckTool";
import { PickupPointsEditor } from "@/components/admin/PickupPointsEditor";
import { SeedButton } from "@/components/admin/SeedButton";
import { getStaffSession } from "@/lib/admin-guard";
import { NoAccess, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

export default async function BranchesPage() {
  if ((await getStaffSession())?.role !== "owner") return <NoAccess />;
  const configured = sheetConfig().configured;
  const store = await loadStoreForPage();
  return (
    <>
      <PageTitle title="Branches & delivery" sub="Branch details, verified map pins, pincode coverage and delivery fees." />
      {!configured && <SetupRequired />}
      {configured && store.error && <SheetError error={store.error} />}
      {configured && !store.error && (!store.sections.branches || !store.sections.coverage || !store.sections.settings) && (
        <SeedButton what="branches, coverage or delivery settings" />
      )}

      <section className="mt-6">
        <h2 className="mb-3 font-serif text-2xl">Delivery check</h2>
        <DeliveryCheckTool />
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-serif text-2xl">Branches</h2>
        <BranchesEditor initial={store.branches} rev={store.revs?.branches ?? 0} canSave={configured && !store.error} />
      </section>

      <section id="pickup" className="mt-10 scroll-mt-28">
        <h2 className="mb-1 font-serif text-2xl">Pickup points</h2>
        <p className="mb-3 text-sm text-muted">Separate from the branches above. Customers see a pickup point only after you set it to Ready.</p>
        <PickupPointsEditor initial={store.pickupPoints} rev={store.revs?.pickupPoints ?? 0} canSave={configured && !store.error} />
      </section>

      <section id="coverage" className="mt-10 scroll-mt-28">
        <h2 className="mb-1 font-serif text-2xl">Pincode coverage</h2>
        <p className="mb-3 text-sm text-muted">
          Only pincodes listed here get a serving branch. Any other pincode in the Hyderabad or Nizamabad zone shows &ldquo;Please
          contact us to confirm delivery to this pincode&rdquo;. There is no default branch.
        </p>
        <CoverageEditor
          initial={Object.entries(store.coverage).map(([pincode, branchId]) => ({ pincode, branchId }))}
          branches={store.branches}
          rev={store.revs?.coverage ?? 0}
          canSave={configured && !store.error}
        />
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-serif text-2xl">Delivery settings</h2>
        <SettingsEditor initial={store.settings} rev={store.revs?.settings ?? 0} canSave={configured && !store.error} />
      </section>
    </>
  );
}
