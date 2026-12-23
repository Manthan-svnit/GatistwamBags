import type { Metadata } from "next";
import { CartContents } from "@/components/cart/cart-contents";
import { Section } from "@/components/layout/section";

export const metadata: Metadata = {
  title: "Your cart | Gatistwam",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <Section className="pt-8 pb-16">
      <div className="space-y-6">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          Your cart
        </h1>
        <CartContents layout="page" />
      </div>
    </Section>
  );
}
