import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogListing } from "@/components/shop/catalog-listing";
import { CategoryBubbleRow } from "@/components/shop/category-bubble";
import { CollectionHero } from "@/components/shop/collection-hero";
import { ListingSkeleton } from "@/components/shop/listing-skeleton";
import { ListingContainer } from "@/components/layout/listing-container";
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
      <div>
        <CollectionHero
          title="Search"
          description="Type what you are looking for in the search box in the header."
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
          categories={categories}
          currentKey={null}
        />
        <ListingContainer className="py-8">
          <CategoryBubbleRow categories={categories} />
        </ListingContainer>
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
      currentKey={null}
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
