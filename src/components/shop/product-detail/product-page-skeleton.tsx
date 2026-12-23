import { Skeleton } from "@/components/ui/skeleton";

export function ProductPageSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-4 w-56" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-3">
          <Skeleton className="aspect-[4/5] w-full rounded-lg" />
          <div className="flex gap-2">
            <Skeleton className="size-16 rounded-md sm:size-20" />
            <Skeleton className="size-16 rounded-md sm:size-20" />
            <Skeleton className="size-16 rounded-md sm:size-20" />
          </div>
        </div>
        <div className="space-y-5">
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-20" />
          </div>
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-8 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-24" />
            <Skeleton className="h-11 w-24" />
          </div>
          <Skeleton className="h-[52px] w-full" />
          <Skeleton className="h-[52px] w-full" />
        </div>
      </div>
    </div>
  );
}
