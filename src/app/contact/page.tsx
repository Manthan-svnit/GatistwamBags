import type { Metadata } from "next";
import Link from "next/link";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { Section } from "@/components/layout/section";
import { ContactCards } from "@/components/shop/contact-cards";

export const metadata: Metadata = {
  title: "Contact us | Gatistwam",
  description: "We are happy to help with orders, gifting and custom requests.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div>
      <PageHeader
        title="Contact us"
        description="We are happy to help with orders, gifting and custom requests."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />

      <ListingContainer className="py-10 md:py-14">
        <ContactCards />
      </ListingContainer>

      <Section tone="tint">
        <div className="space-y-4">
          <h2 className="font-heading text-2xl font-semibold text-primary">Before you write</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Quick answers to common questions about delivery, returns, and care are available on
            these pages:
          </p>
          <ul className="flex flex-wrap gap-4 text-sm font-medium">
            <li>
              <Link href="/faq" className="text-brand underline underline-offset-4 hover:text-primary">
                FAQ
              </Link>
            </li>
            <li>
              <Link
                href="/policies/shipping"
                className="text-brand underline underline-offset-4 hover:text-primary"
              >
                Shipping policy
              </Link>
            </li>
            <li>
              <Link
                href="/policies/returns"
                className="text-brand underline underline-offset-4 hover:text-primary"
              >
                Returns and refunds
              </Link>
            </li>
          </ul>
        </div>
      </Section>
    </div>
  );
}
