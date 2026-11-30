import { getStaffSession } from "@/lib/admin-guard";
import { sheetConfig } from "@/lib/sheet";
import { OWNER_NAME, OWNER_USERNAME, fetchStaff, publicStaff } from "@/lib/staff";
import { StaffManager } from "@/components/admin/crm/StaffManager";
import { loadStoreForPage } from "@/lib/store";
import { Card, NoAccess, PageTitle, SetupRequired, SheetError } from "@/components/admin/ui";

export default async function StaffPage() {
  if ((await getStaffSession())?.role !== "owner") return <NoAccess />;
  if (!sheetConfig().configured)
    return (
      <>
        <PageTitle title="Staff" />
        <SetupRequired />
      </>
    );
  const [staff, store] = await Promise.all([fetchStaff(), loadStoreForPage()]);
  if (!staff) return <SheetError error="Could not read staff accounts." />;
  return (
    <>
      <PageTitle title="Staff" sub="Only the owner can add, disable or reset staff accounts. There is no public sign-up." />
      <Card className="mb-4 text-sm">
        <p><strong>{OWNER_NAME}</strong> · username <code className="text-gold">{OWNER_USERNAME}</code> · Owner</p>
        <p className="mt-1 text-xs text-muted">The owner password is the ADMIN_PASSWORD setting in Vercel. Change it there.</p>
      </Card>
      <StaffManager initial={staff.map(publicStaff)} branches={[...store.branches.filter((b) => b.active).map((b) => ({ id: b.id, name: b.name })), ...store.pickupPoints.map((p) => ({ id: p.id, name: `${p.publicName || p.name} (pickup point)` }))]} />
    </>
  );
}
