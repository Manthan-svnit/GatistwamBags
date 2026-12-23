"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  buildListingHref,
  type FilterOptions,
  type ListingState,
  type ProductSort,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { FilterPanel } from "./filter-panel";

export interface ListingToolbarProps {
  basePath: string;
  state: ListingState;
  options: FilterOptions;
  total: number;
  activeFilterCount: number;
  defaultSort?: ProductSort;
  pageSize?: number;
  className?: string;
}

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "best-selling", label: "Best selling" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
];

export function ListingToolbar({
  basePath,
  state,
  options,
  total,
  activeFilterCount,
  defaultSort = "featured",
  pageSize = 12,
  className,
}: ListingToolbarProps) {
  const router = useRouter();
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const sortSelectId = React.useId();

  const start = total === 0 ? 0 : (state.page - 1) * pageSize + 1;
  const end = Math.min(total, state.page * pageSize);
  const resultText =
    total === 0
      ? "0 products"
      : total <= pageSize
        ? `${total} ${total === 1 ? "product" : "products"}`
        : `Showing ${start} to ${end} of ${total}`;

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextSort = event.target.value as ProductSort;
    const href = buildListingHref(basePath, state, { sort: nextSort, page: 1 }, undefined, {
      defaultSort,
    });
    React.startTransition(() => {
      router.push(href, { scroll: false });
    });
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-y border-border py-3",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="lg:hidden">
          <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
            <SheetTrigger asChild>
              <Button type="button" variant="outline" className="gap-2">
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 && <Badge variant="new">{activeFilterCount}</Badge>}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto p-0">
              <SheetHeader className="border-b border-border pr-14">
                <SheetTitle>Filters</SheetTitle>
                <SheetDescription className="sr-only">
                  Filter products by price, material, and availability
                </SheetDescription>
              </SheetHeader>
              <div className="p-4">
                <FilterPanel
                  basePath={basePath}
                  state={state}
                  options={options}
                  autoApply={false}
                  defaultSort={defaultSort}
                  onApplied={() => setFiltersOpen(false)}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <p aria-live="polite" className="text-sm font-medium text-muted-foreground">
          {resultText}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor={sortSelectId} className="shrink-0 whitespace-nowrap">
          Sort by
        </Label>
        <select
          id={sortSelectId}
          value={state.sort}
          onChange={handleSortChange}
          className="h-11 rounded-md border border-input bg-background px-3 py-2 text-base text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
