import { ListingContainer } from "@/components/layout/listing-container";
import { ProductGridSkeleton } from "@/components/shop/product-grid";
import { Skeleton } from "@/components/ui/skeleton";

export function ListingSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="border-b border-card-border bg-gradient-to-r from-card-tint to-brand-soft/50">
        <ListingContainer className="space-y-4 py-6 md:py-10">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="flex gap-2 pt-2">
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
          </div>
        </ListingContainer>
      </div>

      <ListingContainer className="py-6 md:py-8">
        <div className="lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-8 xl:gap-10">
          <div className="hidden space-y-4 lg:block">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-10 w-44" />
            </div>
            <ProductGridSkeleton count={12} density="listing" />
          </div>
        </div>
      </ListingContainer>
    </div>
  );
}
