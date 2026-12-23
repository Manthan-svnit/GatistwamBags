import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { ProductCard, ProductCardSkeleton } from "./product-card";

export interface ProductGridProps {
  products: Product[];
  variant?: "standard" | "compact";
  density?: "default" | "listing";
  priorityCount?: number;
  emptyState?: ReactNode;
  "aria-label"?: string;
  className?: string;
}

const densityClasses = {
  default: "grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6",
  listing: "grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4 xl:gap-6",
} as const;

export function ProductGrid({
  products,
  variant = "standard",
  density = "default",
  priorityCount = 4,
  emptyState,
  "aria-label": ariaLabel = "Products",
  className,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      emptyState ?? (
        <EmptyState title="No products found" description="Try changing your filters." />
      )
    );
  }

  return (
    <ul aria-label={ariaLabel} className={cn("grid", densityClasses[density], className)}>
      {products.map((product, index) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} variant={variant} priority={index < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({
  count = 4,
  variant = "standard",
  density = "default",
  className,
}: {
  count?: number;
  variant?: "standard" | "compact";
  density?: "default" | "listing";
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("grid", densityClasses[density], className)}>
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} variant={variant} />
      ))}
    </div>
  );
}
