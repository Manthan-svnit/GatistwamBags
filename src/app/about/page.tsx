import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Section } from "@/components/layout/section";
import { StorySection } from "@/components/sections/story-section";
import { WhyChooseUs } from "@/components/sections/why-choose-us";
import { SectionHeader } from "@/components/shop/section-header";
import { Button } from "@/components/ui/button";
import { makingSteps } from "@/config/about";
import { story, whyItems } from "@/config/home";

export const metadata: Metadata = {
  title: "About Gatistwam | Gatistwam",
  description: "Handmade eco-friendly bags, made with care.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="About Gatistwam"
        description="Handmade eco-friendly bags, made with care."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
      />

      <Section>
        <StorySection story={story} />
      </Section>

      <Section id="how-we-make" tone="tint">
        <div className="space-y-10">
          <SectionHeader title="How we make a bag" />
          <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {makingSteps.map((step, index) => (
              <li
                key={step.title}
                className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand-soft font-heading text-base font-bold text-brand">
                  {index + 1}
                </span>
                <h3 className="font-heading text-lg font-semibold text-primary">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section>
        <WhyChooseUs items={whyItems} />
      </Section>

      <Section tone="tint">
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="font-heading text-3xl font-semibold text-primary">Find your bag</h2>
          <p className="max-w-lg text-base text-muted-foreground">
            Explore our handmade cotton, canvas, and jute bags for daily carry and gifting.
          </p>
          <Button asChild size="lg">
            <Link href="/collections/all">Shop all bags</Link>
          </Button>
        </div>
      </Section>
    </div>
  );
}
