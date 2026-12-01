import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/admin-guard";
import { AdminProvider } from "@/components/admin/AdminContext";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "CRM", robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");
  return (
    <AdminProvider value={{ csrf: session.csrf, role: session.role, name: session.name, uid: session.uid }}>
      <div className="theme-light min-h-screen bg-ink text-cream">
        <AdminNav />
        <main className="px-4 py-6 pb-24 md:ml-60 md:px-8"><div className="mx-auto max-w-6xl">{children}</div></main>
      </div>
    </AdminProvider>
  );
}
