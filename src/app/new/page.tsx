import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogListing } from "@/components/shop/catalog-listing";
import { ListingSkeleton } from "@/components/shop/listing-skeleton";
import type { RawSearchParams } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "New arrivals | Gatistwam",
  description: "Our latest handmade bags.",
  alternates: { canonical: "/new" },
};

export default function NewArrivalsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CatalogListing
        basePath="/new"
        heading="New arrivals"
        description="Our latest handmade bags."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "New arrivals" }]}
        scope={{ isNew: true }}
        searchParams={searchParams}
        defaultSort="newest"
        currentKey="new"
      />
    </Suspense>
  );
}
