import Link from "next/link";
import { X } from "lucide-react";
import {
  buildListingHref,
  type ListingState,
  type ListingStateKey,
  type ProductSort,
} from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export interface ActiveFiltersProps {
  basePath: string;
  state: ListingState;
  defaultSort?: ProductSort;
  className?: string;
}

interface FilterChip {
  key: string;
  label: string;
  removeKeys: ListingStateKey[];
}

function getPriceLabel(minRupees?: number, maxRupees?: number): string {
  if (minRupees !== undefined && maxRupees !== undefined) {
    return `${formatINR(minRupees * 100)} – ${formatINR(maxRupees * 100)}`;
  }
  if (maxRupees !== undefined) {
    return `Under ${formatINR(maxRupees * 100)}`;
  }
  return `Over ${formatINR((minRupees ?? 0) * 100)}`;
}

export function ActiveFilters({
  basePath,
  state,
  defaultSort = "featured",
  className,
}: ActiveFiltersProps) {
  const chips: FilterChip[] = [];

  if (state.minRupees !== undefined || state.maxRupees !== undefined) {
    chips.push({
      key: "price",
      label: getPriceLabel(state.minRupees, state.maxRupees),
      removeKeys: ["minRupees", "maxRupees"],
    });
  }

  if (state.material) {
    chips.push({
      key: "material",
      label: state.material,
      removeKeys: ["material"],
    });
  }

  if (state.inStockOnly) {
    chips.push({
      key: "instock",
      label: "In stock only",
      removeKeys: ["inStockOnly"],
    });
  }

  if (chips.length === 0) {
    return null;
  }

  const clearAllHref = buildListingHref(
    basePath,
    state,
    undefined,
    ["minRupees", "maxRupees", "material", "inStockOnly"],
    { defaultSort },
  );

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={buildListingHref(basePath, state, undefined, chip.removeKeys, { defaultSort })}
          aria-label={`Remove filter: ${chip.label}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-card-border bg-accent px-3 text-sm font-medium text-primary transition-colors hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <span>{chip.label}</span>
          <X className="size-3.5" aria-hidden="true" />
        </Link>
      ))}

      {chips.length >= 2 && (
        <Link
          href={clearAllHref}
          className="inline-flex min-h-9 items-center rounded-sm px-2 text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Clear all
        </Link>
      )}
    </div>
  );
}
