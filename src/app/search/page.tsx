import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogListing } from "@/components/shop/catalog-listing";
import { CategoryBubbleRow } from "@/components/shop/category-bubble";
import { ListingSkeleton } from "@/components/shop/listing-skeleton";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { catalog, parseListingParams, type RawSearchParams } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Search | Gatistwam",
  robots: { index: false, follow: true },
};

async function SearchContent({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const raw = await searchParams;
  const { state } = parseListingParams(raw, { defaultSort: "featured" });
  const q = state.q;

  if (!q) {
    const categories = await catalog.getCategories();
    return (
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-3">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Search" }]} />
          <h1 className="font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            Search
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Type what you are looking for in the search box in the header.
          </p>
        </div>
        <CategoryBubbleRow categories={categories} />
      </div>
    );
  }

  return (
    <CatalogListing
      basePath="/search"
      heading={`Results for “${q}”`}
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
      scope={{ query: q }}
      searchParams={Promise.resolve(raw)}
      defaultSort="featured"
      emptyTitle={`No results for “${q}”`}
      emptyDescription="Check the spelling or browse a category."
    />
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}
