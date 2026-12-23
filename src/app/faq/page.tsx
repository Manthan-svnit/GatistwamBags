import type { Metadata } from "next";
import Link from "next/link";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { FaqAccordion } from "@/components/shop/faq-accordion";
import { Button } from "@/components/ui/button";
import { faqGroups } from "@/config/faq";

export const metadata: Metadata = {
  title: "Frequently asked questions | Gatistwam",
  description: "Answers about orders, payments, delivery, returns, and caring for handmade bags.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <div>
      <PageHeader
        title="Frequently asked questions"
        description="Quick answers about orders, shipping, returns, and handmade care."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "FAQ" }]}
      />

      <ListingContainer className="space-y-10 py-10 md:py-14">
        <div className="max-w-4xl">
          <FaqAccordion groups={faqGroups} />
        </div>

        <div className="flex max-w-4xl flex-col items-start justify-between gap-4 rounded-lg border border-card-border bg-brand-soft/40 p-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-semibold text-primary">Still need help?</h2>
            <p className="text-sm text-muted-foreground">
              Send us a message and we will get back to you soon.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/contact">Contact us</Link>
          </Button>
        </div>
      </ListingContainer>
    </div>
  );
}
