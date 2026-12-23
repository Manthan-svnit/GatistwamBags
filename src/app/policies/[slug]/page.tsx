import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyPage } from "@/components/shop/policy-page";
import { getPolicyBySlug, policySlugs } from "@/config/policies";

interface PolicyRouteProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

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
    title: `${policy.title} | Gatistwam`,
    description: policy.description,
    alternates: { canonical: `/policies/${policy.slug}` },
  };
}

async function PolicyContent({ params }: PolicyRouteProps) {
  const { slug } = await params;
  const policy = getPolicyBySlug(slug);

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
