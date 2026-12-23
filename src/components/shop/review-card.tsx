import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Stars } from "@/components/ui/stars";
import type { Testimonial } from "@/lib/catalog";

export interface ReviewCardProps {
  review: Testimonial;
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function ReviewCard({ review }: ReviewCardProps) {
  const formattedDate = dateFormatter.format(new Date(review.createdAt));

  return (
    <article className="flex h-full flex-col gap-2.5 rounded-lg border border-border bg-card p-5">
      <Stars rating={review.rating} size="sm" />
      <h3 className="font-heading text-base font-semibold text-primary">{review.title}</h3>
      <p className="flex-1 text-sm leading-relaxed text-foreground">{review.body}</p>
      <div className="space-y-1 pt-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-foreground">{review.author}</span>
          {review.verified && (
            <span className="inline-flex items-center gap-1 text-success">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              <span>Verified buyer</span>
            </span>
          )}
          <time dateTime={review.createdAt}>{formattedDate}</time>
        </div>
        <p>
          About:{" "}
          <Link
            href={`/products/${review.productSlug}`}
            className="font-medium text-primary underline-offset-4 hover:text-brand hover:underline"
          >
            {review.productName}
          </Link>
        </p>
      </div>
    </article>
  );
}
