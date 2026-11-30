import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { authConfig } from "@/lib/auth";
import { getAdminSession } from "@/lib/admin-guard";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const cfg = authConfig();
  if (cfg.ok && (await getAdminSession())) redirect("/admin");
  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4 text-cream">
      <div className="w-full max-w-sm">
        <p className="text-center font-serif text-2xl">
          AB Glow <span className="text-gold">Admin</span>
        </p>
        {cfg.ok ? (
          <LoginForm />
        ) : (
          <div className="mt-6 rounded-xl border border-gold/40 bg-ink2 p-5 text-sm">
            <p className="eyebrow">Setup required</p>
            <p className="mt-2 text-cream/85">Owner login is not configured yet, so the dashboard is locked.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-cream/75">
              {cfg.problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <p className="mt-3 text-cream/75">
              Add <code className="text-gold">ADMIN_PASSWORD</code> (a PIN of 6+ digits, or 12+ characters) and <code className="text-gold">ADMIN_SESSION_SECRET</code> (32+ random
              characters) in Vercel → Settings → Environment Variables, then redeploy.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
