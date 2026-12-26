import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { Logo } from "@/components/layout/logo";
import { getCurrentAdmin } from "@/lib/auth/require-admin";
import { getSafeRedirectPath } from "@/lib/auth/safe-redirect";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

interface AdminLoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getErrorCopy(code: string | undefined): string | undefined {
  switch (code) {
    case "not_authorized":
      return "This account is not authorized to access the admin panel.";
    case "access_denied":
      return "Google sign-in was cancelled. Please try again.";
    case "exchange_failed":
      return "Could not complete Google sign-in. Please ensure cookies are enabled and try again.";
    case "oauth_failed":
      return "Google sign-in could not be completed. Please try again.";
    case "auth_error":
      return "We could not verify your account right now. Please try again.";
    default:
      return undefined;
  }
}

function readFirst(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function AdminLoginContent({ searchParams }: AdminLoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeRedirectPath(readFirst(params.next), "/admin");
  const initialError = getErrorCopy(readFirst(params.error));

  const existingAdmin = await getCurrentAdmin();
  if (existingAdmin) {
    redirect(nextPath);
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-12">
      <div className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="space-y-1.5 text-center">
          <div className="flex justify-center">
            <Logo variant="footer" />
          </div>
          <h1 className="font-heading text-2xl font-semibold text-foreground">Admin sign in</h1>
          <p className="text-sm text-muted-foreground">
            Authorized team members only.
          </p>
        </div>

        <AdminLoginForm nextPath={nextPath} initialError={initialError} />

        <div className="flex flex-wrap items-center justify-center gap-x-4 pt-2 text-center">
          <Link
            href="/account"
            className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium text-primary underline-offset-4 hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Go to your account
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium text-primary underline-offset-4 hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Back to storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  return (
    <Suspense fallback={null}>
      <AdminLoginContent searchParams={searchParams} />
    </Suspense>
  );
}
