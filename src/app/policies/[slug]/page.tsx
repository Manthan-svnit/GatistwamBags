import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyPage } from "@/components/shop/policy-page";
import { getPolicyBySlug, policySlugs } from "@/config/policies";
import { getSiteSettings } from "@/lib/content/storefront-content";

interface PolicyRouteProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return policySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PolicyRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const policy = getPolicyBySlug(slug);

  if (!policy) {
    notFound();
  }

  return {
    title: policy.title,
    description: policy.description,
    alternates: { canonical: `/policies/${policy.slug}` },
  };
}

async function PolicyContent({ params }: PolicyRouteProps) {
  const [{ slug }, settings] = await Promise.all([params, getSiteSettings()]);
  const policy = getPolicyBySlug(slug, settings);

  if (!policy) {
    notFound();
  }

  return <PolicyPage policy={policy} />;
}

export default function PolicyRoutePage({ params }: PolicyRouteProps) {
  return (
    <Suspense fallback={null}>
      <PolicyContent params={params} />
    </Suspense>
  );
}
