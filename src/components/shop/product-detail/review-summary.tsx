import { Stars } from "@/components/ui/stars";
import type { Review } from "@/lib/catalog";

export interface ReviewSummaryProps {
  reviews: Review[];
}

export function ReviewSummary({ reviews }: ReviewSummaryProps) {
  if (reviews.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        No reviews yet. Reviews from verified buyers will appear here.
      </p>
    );
  }

  const total = reviews.length;
  const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
  const average = Math.round((sum / total) * 10) / 10;

  const counts = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((review) => review.rating === star).length;
    const percent = Math.round((count / total) * 100);
    return { star, count, percent };
  });

  return (
    <div className="grid grid-cols-1 gap-6 rounded-lg border border-border bg-card p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10">
      <div className="flex flex-col items-center gap-2 text-center sm:min-w-36">
        <p className="font-heading text-4xl font-bold text-primary">{average.toFixed(1)}</p>
        <Stars rating={average} size="md" />
        <p className="text-xs text-muted-foreground">
          Based on {total} {total === 1 ? "review" : "reviews"}
        </p>
      </div>

      <ul className="space-y-2">
        {counts.map(({ star, count, percent }) => (
          <li key={star} className="flex items-center gap-3 text-sm">
            <span className="w-12 shrink-0 text-xs font-medium text-foreground">{star} star</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
            </div>
            <span className="w-8 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
              {count}
            </span>
            <span className="sr-only">
              {star} {star === 1 ? "star" : "stars"}: {count} {count === 1 ? "review" : "reviews"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
