import { SectionHeader } from "@/components/shop/section-header";
import { Stars } from "@/components/ui/stars";
import type { Testimonial } from "@/lib/catalog";

export interface TestimonialsProps {
  testimonials: Testimonial[];
}

export function Testimonials({ testimonials }: TestimonialsProps) {
  if (testimonials.length === 0) {
    return null;
  }

  return (
    <div className="space-y-10">
      <SectionHeader title="What our customers say" />
      <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        {testimonials.map((testimonial) => (
          <li
            key={testimonial.id}
            className="flex shrink-0 basis-[85%] snap-start flex-col gap-3 rounded-lg border border-border bg-card p-6 md:basis-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">{testimonial.author}</p>
              <Stars rating={testimonial.rating} size="sm" />
            </div>
            <h3 className="font-heading text-base font-semibold text-primary">
              {testimonial.title}
            </h3>
            <p className="flex-1 text-sm leading-relaxed text-foreground">{testimonial.body}</p>
            <p className="pt-2 text-xs text-muted-foreground">
              Reviewed: {testimonial.productName}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
