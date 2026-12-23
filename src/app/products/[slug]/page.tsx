import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailContent } from "@/components/shop/product-detail/product-detail-content";
import { ProductPageSkeleton } from "@/components/shop/product-detail/product-page-skeleton";
import { catalog } from "@/lib/catalog";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = await catalog.getAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await catalog.getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const firstImage = product.images[0];

  return {
    title: `${product.name} | Gatistwam`,
    description: product.shortDescription,
    alternates: { canonical: `/products/${slug}` },
    openGraph: {
      title: product.name,
      description: product.shortDescription,
      type: "website",
      images: firstImage ? [{ url: firstImage.src, alt: firstImage.alt }] : undefined,
    },
  };
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  return <ProductDetailContent slug={slug} />;
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
