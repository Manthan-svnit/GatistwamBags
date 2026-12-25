import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/account/password-reset-forms";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getCurrentAccountSession } from "@/lib/auth/require-admin";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your Gatistwam account.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const session = await getCurrentAccountSession();

  return (
    <div>
      <PageHeader
        title="Reset password"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Account", href: "/account" },
          { label: "Reset password" },
        ]}
      />

      <ListingContainer className="py-10 md:py-16">
        <div className="mx-auto w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          {session.user ? (
            <ResetPasswordForm />
          ) : (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                Your reset link has expired or is invalid. Request a new password reset link to
                continue.
              </p>
              <Button asChild className="w-full">
                <Link href="/account/forgot-password">Request new link</Link>
              </Button>
            </div>
          )}
        </div>
      </ListingContainer>
    </div>
  );
}
