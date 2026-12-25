import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/account/password-reset-forms";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a password reset link for your Gatistwam account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div>
      <PageHeader
        title="Forgot password"
        description="Enter your email and we will send you a link to reset your password."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Account", href: "/account" },
          { label: "Forgot password" },
        ]}
      />

      <ListingContainer className="py-10 md:py-16">
        <div className="mx-auto w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <ForgotPasswordForm />
        </div>
      </ListingContainer>
    </div>
  );
}
