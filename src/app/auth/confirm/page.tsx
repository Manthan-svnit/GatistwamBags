import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmOtpForm } from "@/components/account/confirm-otp-form";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Confirm link",
  description: "Verify your Gatistwam email confirmation or password reset link.",
  robots: { index: false, follow: false },
};

type ConfirmType = "signup" | "email" | "recovery";

function readFirst(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseConfirmType(value: string | undefined): ConfirmType | null {
  if (value === "signup" || value === "email" || value === "recovery") {
    return value;
  }
  return null;
}

async function ConfirmContent({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const tokenHash = readFirst(params.token_hash)?.trim();
  const type = parseConfirmType(readFirst(params.type));
  const nextPath = readFirst(params.next)?.trim();

  if (!tokenHash || !type) {
    return (
      <section className="mx-auto max-w-md space-y-4 rounded-lg border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <h2 className="font-heading text-2xl font-semibold text-primary">Invalid link</h2>
        <p className="text-sm text-muted-foreground">
          This verification link is incomplete or invalid. Please request a fresh link from your
          account page.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button asChild variant="outline">
            <Link href="/account">Go to account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/account/forgot-password">Forgot password</Link>
          </Button>
        </div>
      </section>
    );
  }

  const isRecovery = type === "recovery";

  return (
    <section className="mx-auto max-w-md space-y-5 rounded-lg border border-border bg-card p-6 text-center shadow-sm sm:p-8">
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-semibold text-primary">
          {isRecovery ? "Reset your password" : "Confirm your email"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {isRecovery
            ? "Press the button below to verify your link and choose a new password. This step protects your link from automated email scanners."
            : "Press the button below to confirm your email address and sign in to your Gatistwam account."}
        </p>
      </div>

      <ConfirmOtpForm tokenHash={tokenHash} type={type} nextPath={nextPath} />
    </section>
  );
}

export default function AuthConfirmPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div>
      <PageHeader
        title="Verify your link"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Account", href: "/account" }, { label: "Verify" }]}
      />

      <ListingContainer className="py-10 md:py-16">
        <Suspense fallback={null}>
          <ConfirmContent searchParams={searchParams} />
        </Suspense>
      </ListingContainer>
    </div>
  );
}
