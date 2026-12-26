import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MfaVerifyForm } from "@/components/admin/mfa-verify-form";
import { Logo } from "@/components/layout/logo";
import { signOutAction } from "@/lib/auth/actions";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getSafeRedirectPath } from "@/lib/auth/safe-redirect";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Two-factor verification",
  robots: { index: false, follow: false },
};

interface AdminMfaPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AdminMfaPage({ searchParams }: AdminMfaPageProps) {
  await requireAdmin({ allowMfaPending: true });
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = getSafeRedirectPath(rawNext, "/admin");

  const supabase = await createSupabaseServerClient();
  const [aalRes, factorsRes] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  const verifiedTotp = factorsRes.data?.totp?.find((f) => f.status === "verified");
  if (!verifiedTotp || aalRes.data?.currentLevel === "aal2") {
    redirect(nextPath);
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-12">
      <div className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <Logo variant="footer" />
          </div>
          <h1 className="font-heading text-2xl font-semibold text-foreground">
            Two-factor verification
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter the 6-digit code from your authenticator app to access the admin panel.
          </p>
        </div>

        <MfaVerifyForm factorId={verifiedTotp.id} nextPath={nextPath} />

        <form action={signOutAction} className="text-center">
          <Button type="submit" variant="ghost">
            Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}
