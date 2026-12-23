import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogListing } from "@/components/shop/catalog-listing";
import { ListingSkeleton } from "@/components/shop/listing-skeleton";
import { catalog, type RawSearchParams } from "@/lib/catalog";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

const ALL_COLLECTION = {
  slug: "all",
  name: "All products",
  description: "Explore our full range of handmade cotton, canvas, and jute bags.",
};

export async function generateStaticParams() {
  const slugs = await catalog.getAllCategorySlugs();
  return [{ slug: "all" }, ...slugs.map((slug) => ({ slug }))];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  if (slug === "all") {
    return {
      title: `${ALL_COLLECTION.name} | Gatistwam`,
      description: ALL_COLLECTION.description,
      alternates: { canonical: "/collections/all" },
    };
  }

  const category = await catalog.getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  return {
    title: `${category.name} | Gatistwam`,
    description: category.description,
    alternates: { canonical: `/collections/${category.slug}` },
  };
}

async function CollectionContent({ params, searchParams }: CollectionPageProps) {
  const { slug } = await params;

  if (slug === "all") {
    return (
      <CatalogListing
        basePath="/collections/all"
        heading={ALL_COLLECTION.name}
        description={ALL_COLLECTION.description}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: ALL_COLLECTION.name }]}
        scope={{}}
        searchParams={searchParams}
        defaultSort="featured"
        currentKey="all"
      />
    );
  }

  const category = await catalog.getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  return (
    <CatalogListing
      basePath={`/collections/${category.slug}`}
      heading={category.name}
      description={category.description}
      breadcrumbs={[{ label: "Home", href: "/" }, { label: category.name }]}
      scope={{ categorySlug: category.slug }}
      searchParams={searchParams}
      defaultSort="featured"
      heroImage={{ src: category.image, alt: category.name }}
      currentKey={category.slug}
    />
  );
}

export default function CollectionPage({ params, searchParams }: CollectionPageProps) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
