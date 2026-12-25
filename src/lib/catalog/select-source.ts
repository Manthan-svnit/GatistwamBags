import { cache } from "react";
import { readCatalogSource } from "@/lib/server-env";
import type { CatalogRepository } from "./engine";
import { sampleCatalog } from "./repository";
import { createSupabaseCatalogRepository, type SupabaseQueryClient } from "./supabase-source";

export function isSupabaseCatalogEnabled(
  sourceEnv: Record<string, string | undefined> = process.env,
): boolean {
  return readCatalogSource(sourceEnv) === "supabase";
}

export function selectCatalogRepository(options?: {
  env?: Record<string, string | undefined>;
  supabaseClient?: SupabaseQueryClient;
}): CatalogRepository {
  if (isSupabaseCatalogEnabled(options?.env)) {
    return createSupabaseCatalogRepository(options?.supabaseClient, cache);
  }
  return sampleCatalog;
}

// Per-request cached resolver: reads CATALOG_SOURCE and Supabase env vars at request time
// (never at module load) and dedupes repeated catalog queries within a single RSC render pass.
const getRequestCatalog = cache((): CatalogRepository => selectCatalogRepository());

export const catalog: CatalogRepository = {
  getCategories: () => getRequestCatalog().getCategories(),
  getCategoryBySlug: (slug) => getRequestCatalog().getCategoryBySlug(slug),
  getProductBySlug: (slug) => getRequestCatalog().getProductBySlug(slug),
  getProductsByIds: (ids) => getRequestCatalog().getProductsByIds(ids),
  listProducts: (options) => getRequestCatalog().listProducts(options),
  getFilterOptions: (scope) => getRequestCatalog().getFilterOptions(scope),
  getFeaturedProducts: (limit) => getRequestCatalog().getFeaturedProducts(limit),
  getNewProducts: (limit) => getRequestCatalog().getNewProducts(limit),
  getBestSellers: (limit) => getRequestCatalog().getBestSellers(limit),
  getRelatedProducts: (productId, limit) =>
    getRequestCatalog().getRelatedProducts(productId, limit),
  getReviewsForProduct: (productId) => getRequestCatalog().getReviewsForProduct(productId),
  getRecentReviews: (limit) => getRequestCatalog().getRecentReviews(limit),
  getReviewStats: () => getRequestCatalog().getReviewStats(),
  getTestimonials: (limit) => getRequestCatalog().getTestimonials(limit),
  getAllProductSlugs: () => getRequestCatalog().getAllProductSlugs(),
  getAllCategorySlugs: () => getRequestCatalog().getAllCategorySlugs(),
};
