import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-guard";
import { AdminProvider } from "@/components/admin/AdminContext";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return (
    <AdminProvider csrf={session.csrf}>
      <div className="min-h-screen bg-ink text-cream">
        <AdminNav />
        <main className="mx-auto max-w-6xl px-4 py-6 pb-24">{children}</main>
      </div>
    </AdminProvider>
  );
}
