"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stars } from "@/components/ui/stars";
import type { Review } from "@/lib/catalog";

export interface ReviewListProps {
  reviews: Review[];
}

const INITIAL_COUNT = 5;

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function formatReviewDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate));
}

export function ReviewList({ reviews }: ReviewListProps) {
  const [expanded, setExpanded] = React.useState(false);

  if (reviews.length === 0) {
    return null;
  }

  const visible = expanded ? reviews : reviews.slice(0, INITIAL_COUNT);
  const hasMore = reviews.length > INITIAL_COUNT;

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        {visible.map((review) => (
          <article
            key={review.id}
            className="space-y-2 rounded-lg border border-border bg-card p-5"
          >
            <Stars rating={review.rating} size="sm" />
            <h3 className="font-heading text-base font-semibold text-primary">{review.title}</h3>
            <p className="text-sm leading-relaxed text-foreground">{review.body}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{review.author}</span>
              {review.verified && (
                <span className="inline-flex items-center gap-1 text-success">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <span>Verified buyer</span>
                </span>
              )}
              <time dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>
            </div>
          </article>
        ))}
      </div>

      {hasMore && (
        <div className="pt-2">
          <Button
            type="button"
            variant="outline"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded ? "Show fewer reviews" : `Show all ${reviews.length} reviews`}
          </Button>
        </div>
      )}
    </div>
  );
}
