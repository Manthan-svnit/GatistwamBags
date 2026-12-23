import { ProductGridSkeleton } from "@/components/shop/product-grid";
import { Skeleton } from "@/components/ui/skeleton";

export function ListingSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex items-center justify-between gap-4 border-y border-border py-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-11 w-48" />
      </div>
      <ProductGridSkeleton count={12} />
    </div>
  );
}
