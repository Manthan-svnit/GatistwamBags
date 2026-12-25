import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminSessionRefresh } from "@/components/admin/admin-session-refresh";
import { ProductForm } from "@/components/admin/product-form";
import { ProductImagesManager } from "@/components/admin/product-images-manager";
import {
  getAdminProductById,
  getAdminProductCategories,
  type AdminProductsClient,
} from "@/lib/admin/products";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";

export const metadata: Metadata = {
  title: "Edit product",
  robots: { index: false, follow: false },
};

interface EditAdminProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditAdminProductPage({ params }: EditAdminProductPageProps) {
  const { id } = await params;
  await requireAdmin({ next: `/admin/products/${id}` });

  const supabase = await createSupabaseServerClient();
  const [product, categories] = await Promise.all([
    getAdminProductById(supabase as unknown as AdminProductsClient, id),
    getAdminProductCategories(supabase as unknown as AdminProductsClient),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <AdminSessionRefresh />

      <div className="space-y-2 border-b border-border pb-5">
        <Link
          href="/admin/products"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to products</span>
        </Link>
        <h1 className="font-heading text-3xl font-bold text-primary">Edit {product.name}</h1>
      </div>

      <ProductImagesManager
        productId={product.id}
        productSlug={product.slug}
        productName={product.name}
        initialImages={product.images}
      />

      <ProductForm product={product} categories={categories} />
    </div>
  );
}
