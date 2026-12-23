import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { FaqGroup } from "@/config/faq";

export interface FaqAccordionProps {
  groups: FaqGroup[];
}

export function FaqAccordion({ groups }: FaqAccordionProps) {
  return (
    <div className="space-y-10">
      <nav aria-label="FAQ sections" className="flex flex-wrap gap-2">
        {groups.map((group) => (
          <a
            key={group.id}
            href={`#${group.id}`}
            className="inline-flex min-h-10 items-center rounded-full border border-card-border bg-card px-4 text-sm font-medium text-primary transition-colors hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {group.title}
          </a>
        ))}
      </nav>

      <div className="space-y-10">
        {groups.map((group) => (
          <section key={group.id} id={group.id} className="scroll-mt-24 space-y-4">
            <h2 className="font-heading text-2xl font-semibold text-primary">{group.title}</h2>
            <div className="rounded-lg border border-border bg-card px-4">
              <Accordion type="single" collapsible>
                {group.items.map((item) => (
                  <AccordionItem key={item.id} value={item.id}>
                    <AccordionTrigger className="text-left text-base font-medium text-foreground">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent>
                      <p className="leading-relaxed text-muted-foreground">{item.answer}</p>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
