import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";

export interface ListingHelpCardProps {
  whatsappNumber?: string;
}

const HELP_MESSAGE = "Hi Gatistwam! I need help choosing a bag.";

export function ListingHelpCard({
  whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER,
}: ListingHelpCardProps) {
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(HELP_MESSAGE)}`
    : null;

  return (
    <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-lg border border-card-border bg-brand-soft/40 p-6 sm:flex-row sm:items-center md:p-8">
      <div className="space-y-1">
        <h2 className="font-heading text-xl font-semibold text-primary">Need help choosing?</h2>
        <p className="text-sm text-muted-foreground">
          Message us and we will help you pick the right bag.
        </p>
      </div>

      {whatsappHref ? (
        <Button asChild variant="default">
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4" aria-hidden="true" />
            <span>Chat on WhatsApp</span>
          </a>
        </Button>
      ) : (
        <Button asChild variant="outline">
          <Link href="/contact">Contact us</Link>
        </Button>
      )}
    </div>
  );
}
