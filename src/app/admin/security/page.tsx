import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminSessionRefresh } from "@/components/admin/admin-session-refresh";
import { MfaSecurityManager } from "@/components/admin/mfa-security-manager";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";

export const metadata: Metadata = {
  title: "Admin security (2FA)",
  robots: { index: false, follow: false },
};

export default async function AdminSecurityPage() {
  const admin = await requireAdmin({ next: "/admin/security" });
  const supabase = await createSupabaseServerClient();

  const [factorsRes, adminRowRes] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase
      .from("admin_users")
      .select("mfa_required")
      .eq("user_id", admin.userId)
      .maybeSingle(),
  ]);

  const verifiedTotp = factorsRes.data?.totp?.find((f) => f.status === "verified") ?? null;
  const mfaRequiredInDb = Boolean(
    !adminRowRes.error && (adminRowRes.data as { mfa_required?: boolean } | null)?.mfa_required,
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <AdminSessionRefresh />
      <div className="space-y-2 border-b border-border pb-5">
        <Link
          href="/admin"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to dashboard</span>
        </Link>
        <h1 className="font-heading text-3xl font-bold text-primary">Security (2FA)</h1>
      </div>

      <MfaSecurityManager
        enrolledFactorId={verifiedTotp?.id ?? null}
        mfaRequiredInDb={mfaRequiredInDb}
      />
    </div>
  );
}
