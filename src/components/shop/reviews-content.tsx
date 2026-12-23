import { MessageSquareQuote } from "lucide-react";
import { ListingContainer } from "@/components/layout/listing-container";
import { PageHeader } from "@/components/layout/page-header";
import { ReviewCard } from "@/components/shop/review-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Stars } from "@/components/ui/stars";
import { catalog } from "@/lib/catalog";

export async function ReviewsContent() {
  const [recentReviews, stats] = await Promise.all([
    catalog.getRecentReviews(24),
    catalog.getReviewStats(),
  ]);

  return (
    <div>
      <PageHeader
        title="Customer reviews"
        description="Honest notes from buyers carrying Gatistwam bags."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Reviews" }]}
      />

      <ListingContainer className="space-y-8 py-10 md:py-14">
        {stats.count > 0 && (
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-6">
            <p className="font-heading text-4xl font-bold text-primary">
              {stats.average.toFixed(1)}
            </p>
            <div className="space-y-1">
              <Stars rating={stats.average} size="md" />
              <p className="text-sm text-muted-foreground">
                Based on {stats.count} {stats.count === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>
        )}

        {recentReviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquareQuote className="size-6" />}
            title="No reviews yet"
            description="Reviews from verified buyers will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentReviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </ListingContainer>
    </div>
  );
}
