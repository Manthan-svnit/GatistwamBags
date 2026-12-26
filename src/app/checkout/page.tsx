import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutClient, type CheckoutPrefill } from "@/components/checkout/checkout-client";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { getCurrentAccountSession, getCurrentUserProfile } from "@/lib/auth/require-admin";
import { isCheckoutEnabled } from "@/lib/checkout/orders";
import { getSiteSettings } from "@/lib/content/storefront-content";
import { env } from "@/lib/env";
import { readCatalogSource } from "@/lib/server-env";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Place your order request and we will contact you to confirm and arrange payment.",
  alternates: { canonical: "/checkout" },
  robots: { index: false, follow: false },
};

const EMPTY_PREFILL: CheckoutPrefill = {
  name: "",
  email: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pinCode: "",
};

export default async function CheckoutPage() {
  const isSupabaseMode = readCatalogSource() === "supabase";
  const checkoutEnabled = isCheckoutEnabled();
  const hasSupabaseEnv = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);

  let prefill: CheckoutPrefill = { ...EMPTY_PREFILL };

  if (isSupabaseMode || hasSupabaseEnv) {
    const session = await getCurrentAccountSession();
    if (!session.user) {
      redirect("/account?next=/checkout");
    }

    const profile = await getCurrentUserProfile(session.user.userId, session.user.fullName);
    prefill = {
      name: profile.fullName,
      email: session.user.email,
      phone: profile.phone ?? "",
      addressLine1: profile.addressLine1 ?? "",
      addressLine2: profile.addressLine2 ?? "",
      city: profile.city ?? "",
      state: profile.state ?? "",
      pinCode: profile.pinCode ?? "",
    };
  }

  const settings = await getSiteSettings();
  const turnstileSiteKey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
    null;

  return (
    <div>
      <PageHeader
        title="Checkout"
        description="We will contact you after you place your order to confirm availability and arrange payment."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout" },
        ]}
      />

      <ListingContainer className="py-8 md:py-12">
        <CheckoutClient
          prefill={prefill}
          shippingFeePaise={settings.shippingFeePaise}
          checkoutEnabled={checkoutEnabled}
          isSupabaseMode={isSupabaseMode}
          turnstileSiteKey={turnstileSiteKey}
        />
      </ListingContainer>
    </div>
  );
}
