import { getStaffSession } from "@/lib/admin-guard";
import { site } from "@/config/site";
import { CampaignLinkBuilder } from "@/components/admin/CampaignLinkBuilder";
import { NoAccess, PageTitle } from "@/components/admin/ui";

export default async function CampaignLinksPage() {
  if ((await getStaffSession())?.role !== "owner") return <NoAccess />;
  const base = process.env.NEXT_PUBLIC_SITE_URL && !/abglow\.shop/.test(process.env.NEXT_PUBLIC_SITE_URL) ? process.env.NEXT_PUBLIC_SITE_URL : "https://ab-glow-beauty-shop.vercel.app";
  return (
    <>
      <PageTitle title="Campaign links" sub="Tag every link you share (banner, Instagram bio, flyers) so orders and enquiries show where they came from." />
      <CampaignLinkBuilder base={base} fallbackDomain={site.url} />
    </>
  );
}
