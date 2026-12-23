import Link from "next/link";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { Prose } from "@/components/layout/prose";
import { Button } from "@/components/ui/button";
import type { Policy } from "@/config/policies";
import { siteConfig } from "@/config/site";

export interface PolicyPageProps {
  policy: Policy;
}

export function PolicyPage({ policy }: PolicyPageProps) {
  return (
    <div>
      <PageHeader
        title={policy.title}
        description={policy.description}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Policies" },
          { label: policy.title },
        ]}
      />

      <ListingContainer className="py-10 md:py-14">
        <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
          <nav
            aria-label="On this page"
            className="hidden lg:sticky lg:top-24 lg:block lg:self-start"
          >
            <p className="mb-3 text-xs font-semibold tracking-wide text-primary uppercase">
              On this page
            </p>
            <ul className="space-y-1 border-l border-border pl-3 text-sm">
              {policy.sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="inline-flex min-h-8 items-center text-muted-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-8">
            <p className="text-sm text-muted-foreground">
              Last updated: {siteConfig.policiesLastUpdated}
            </p>

            <Prose>
              {policy.sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-24">
                  <h2 className="first:mt-0">{section.heading}</h2>
                  {section.paragraphs?.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                  {section.items && section.items.length > 0 && (
                    <ul>
                      {section.items.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </Prose>

            <div className="flex max-w-3xl flex-col items-start justify-between gap-4 rounded-lg border border-card-border bg-brand-soft/40 p-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h2 className="font-heading text-lg font-semibold text-primary">
                  Questions about this policy?
                </h2>
                <p className="text-sm text-muted-foreground">
                  Reach out and our team will be glad to clarify any detail.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/contact">Contact us</Link>
              </Button>
            </div>
          </div>
        </div>
      </ListingContainer>
    </div>
  );
}
