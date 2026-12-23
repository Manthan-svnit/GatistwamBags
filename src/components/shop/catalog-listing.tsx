import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { ListingContainer } from "@/components/layout/listing-container";
import { type BreadcrumbItem } from "@/components/ui/breadcrumbs";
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
import { CollectionHero } from "./collection-hero";
import { FilterPanel } from "./filter-panel";
import { ListingHelpCard } from "./listing-help-card";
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
  heroImage?: { src: string; alt?: string };
  currentKey?: "all" | "new" | string | null;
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
  heroImage,
  currentKey = null,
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

  const [result, filterOptions, categories] = await Promise.all([
    catalog.listProducts(mergedOptions),
    catalog.getFilterOptions(scope),
    catalog.getCategories(),
  ]);

  const syncedState = {
    ...mergedState,
    page: result.page,
  };

  const activeFilterCount = countActiveFilters(syncedState);
  const from = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const to = Math.min(result.total, result.page * result.pageSize);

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
    <div>
      <CollectionHero
        title={heading}
        description={description}
        breadcrumbs={breadcrumbs}
        productCount={result.total}
        image={heroImage}
        categories={categories}
        currentKey={currentKey}
      />

      <ListingContainer className="py-6 md:py-8">
        <div className="lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-8 xl:gap-10">
          <aside className="hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto pr-2 lg:sticky lg:top-24 lg:block">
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
              from={from}
              to={to}
              activeFilterCount={activeFilterCount}
              defaultSort={defaultSort}
              pageSize={pageSize}
            />

            <ActiveFilters basePath={basePath} state={syncedState} defaultSort={defaultSort} />

            <div id="results">
              <ProductGrid
                products={result.items}
                density="listing"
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

            <ListingHelpCard />
          </div>
        </div>
      </ListingContainer>
    </div>
  );
}
