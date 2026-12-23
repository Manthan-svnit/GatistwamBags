import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  buildListingHref,
  catalog,
  countActiveFilters,
  parseListingParams,
  type FilterScope,
  type ProductSort,
  type RawSearchParams,
} from "@/lib/catalog";
import { ActiveFilters } from "./active-filters";
import { FilterPanel } from "./filter-panel";
import { ListingPagination } from "./listing-pagination";
import { ListingToolbar } from "./listing-toolbar";
import { ProductGrid } from "./product-grid";

export interface CatalogListingProps {
  basePath: string;
  heading: string;
  description?: string;
  breadcrumbs: BreadcrumbItem[];
  scope: FilterScope;
  searchParams: Promise<RawSearchParams>;
  defaultSort: ProductSort;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

export async function CatalogListing({
  basePath,
  heading,
  description,
  breadcrumbs,
  scope,
  searchParams,
  defaultSort,
  pageSize = 12,
  emptyTitle = "No products found",
  emptyDescription = "Try removing a filter or searching for something else.",
}: CatalogListingProps) {
  const raw = await searchParams;
  const { state, options } = parseListingParams(raw, { defaultSort, pageSize });

  const mergedState = {
    ...state,
    ...(scope.query !== undefined ? { q: scope.query } : {}),
  };

  const mergedOptions = {
    ...options,
    ...scope,
  };

  const [result, filterOptions] = await Promise.all([
    catalog.listProducts(mergedOptions),
    catalog.getFilterOptions(scope),
  ]);

  const syncedState = {
    ...mergedState,
    page: result.page,
  };

  const activeFilterCount = countActiveFilters(syncedState);
  const clearFiltersHref = buildListingHref(
    basePath,
    {
      sort: defaultSort,
      inStockOnly: false,
      page: 1,
      ...(scope.query !== undefined ? { q: scope.query } : {}),
    },
    undefined,
    undefined,
    { defaultSort },
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Breadcrumbs items={breadcrumbs} />
        <h1 className="font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          {heading}
        </h1>
        {description && <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>

      <div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-10">
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <FilterPanel
            basePath={basePath}
            state={syncedState}
            options={filterOptions}
            autoApply
            defaultSort={defaultSort}
          />
        </aside>

        <div className="min-w-0 space-y-5">
          <ListingToolbar
            basePath={basePath}
            state={syncedState}
            options={filterOptions}
            total={result.total}
            activeFilterCount={activeFilterCount}
            defaultSort={defaultSort}
            pageSize={pageSize}
          />

          <ActiveFilters basePath={basePath} state={syncedState} defaultSort={defaultSort} />

          <div id="results">
            <ProductGrid
              products={result.items}
              priorityCount={4}
              aria-label={heading}
              emptyState={
                <EmptyState
                  icon={<PackageSearch className="size-6" />}
                  title={emptyTitle}
                  description={emptyDescription}
                  action={
                    <Button asChild variant="outline">
                      <Link href={clearFiltersHref}>Clear filters</Link>
                    </Button>
                  }
                />
              }
            />
          </div>

          <ListingPagination
            basePath={basePath}
            state={syncedState}
            totalPages={result.totalPages}
            currentPage={result.page}
            defaultSort={defaultSort}
          />
        </div>
      </div>
    </div>
  );
}
