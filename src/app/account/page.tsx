import { Suspense } from "react";
import type { Metadata } from "next";
import { AccountPanel } from "@/components/account/account-panel";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Your account",
  description: "Sign in to your Gatistwam account.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: false },
};

interface AccountPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default function AccountPage({ searchParams }: AccountPageProps) {
  return (
    <div>
      <PageHeader
        title="Your account"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Account" }]}
      />

      <ListingContainer className="py-10 md:py-16">
        <Suspense fallback={null}>
          <AccountPanel searchParams={searchParams} />
        </Suspense>
      </ListingContainer>
    </div>
  );
}
