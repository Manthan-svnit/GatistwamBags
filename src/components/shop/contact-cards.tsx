import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";
import { isPlaceholder } from "@/lib/placeholders";

export interface ContactCardsProps {
  whatsappNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  hours?: string;
}

const WHATSAPP_HELP_MESSAGE = "Hi Gatistwam! I have a question.";

function toTelHref(phone: string): string {
  const cleaned = phone.trim().replace(/(?!^\+)[^\d]/g, "");
  return `tel:${cleaned}`;
}

export function ContactCards({
  whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  email = siteConfig.email,
  phone = siteConfig.phone,
  address = siteConfig.address,
  hours = siteConfig.supportHours,
}: ContactCardsProps) {
  const emailIsPlaceholder = isPlaceholder(email);
  const phoneIsPlaceholder = isPlaceholder(phone);
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(WHATSAPP_HELP_MESSAGE)}`
    : null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {whatsappHref && (
        <div className="flex flex-col gap-3 rounded-lg border border-card-border bg-card-tint p-6">
          <div className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand">
            <MessageCircle className="size-5" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-lg font-semibold text-primary">WhatsApp</h2>
          <p className="flex-1 text-sm text-muted-foreground">
            Quickest way to ask about products, sizing, or gifting.
          </p>
          <Button asChild variant="default" className="w-fit">
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              Chat on WhatsApp
            </a>
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
        <div className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Mail className="size-5" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-lg font-semibold text-primary">Email</h2>
        {emailIsPlaceholder ? (
          <p className="text-sm text-muted-foreground">{email}</p>
        ) : (
          <a
            href={`mailto:${email}`}
            className="text-sm font-medium text-brand underline underline-offset-4 hover:text-primary"
          >
            {email}
          </a>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
        <div className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Phone className="size-5" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-lg font-semibold text-primary">Phone</h2>
        {phoneIsPlaceholder ? (
          <p className="text-sm text-muted-foreground">{phone}</p>
        ) : (
          <a
            href={toTelHref(phone)}
            className="text-sm font-medium text-brand underline underline-offset-4 hover:text-primary"
          >
            {phone}
          </a>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
        <div className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand">
          <MapPin className="size-5" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-lg font-semibold text-primary">Address</h2>
        <p className="text-sm text-muted-foreground">{address}</p>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
        <div className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Clock className="size-5" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-lg font-semibold text-primary">Support hours</h2>
        <p className="text-sm text-muted-foreground">{hours}</p>
      </div>
    </div>
  );
}
