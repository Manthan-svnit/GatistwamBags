import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, User } from "lucide-react";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Your account | Gatistwam",
  description: "Customer accounts and order tracking are coming soon.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  const whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi Gatistwam! I need help with an order.")}`
    : null;

  return (
    <div>
      <PageHeader
        title="Your account"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Account" }]}
      />

      <ListingContainer className="py-12 md:py-16">
        <EmptyState
          icon={<User className="size-6" />}
          title="Customer accounts and order tracking are coming soon."
          description="For any help with an order, message us and we will sort it out."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/collections/all">Start shopping</Link>
              </Button>
              {whatsappHref && (
                <Button asChild variant="outline">
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" aria-hidden="true" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </Button>
              )}
            </div>
          }
        />
      </ListingContainer>
    </div>
  );
}
