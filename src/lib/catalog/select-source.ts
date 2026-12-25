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
    return createSupabaseCatalogRepository(options?.supabaseClient);
  }
  return sampleCatalog;
}

export const catalog: CatalogRepository = {
  getCategories: () => selectCatalogRepository().getCategories(),
  getCategoryBySlug: (slug) => selectCatalogRepository().getCategoryBySlug(slug),
  getProductBySlug: (slug) => selectCatalogRepository().getProductBySlug(slug),
  getProductsByIds: (ids) => selectCatalogRepository().getProductsByIds(ids),
  listProducts: (options) => selectCatalogRepository().listProducts(options),
  getFilterOptions: (scope) => selectCatalogRepository().getFilterOptions(scope),
  getFeaturedProducts: (limit) => selectCatalogRepository().getFeaturedProducts(limit),
  getNewProducts: (limit) => selectCatalogRepository().getNewProducts(limit),
  getBestSellers: (limit) => selectCatalogRepository().getBestSellers(limit),
  getRelatedProducts: (productId, limit) =>
    selectCatalogRepository().getRelatedProducts(productId, limit),
  getReviewsForProduct: (productId) => selectCatalogRepository().getReviewsForProduct(productId),
  getRecentReviews: (limit) => selectCatalogRepository().getRecentReviews(limit),
  getReviewStats: () => selectCatalogRepository().getReviewStats(),
  getTestimonials: (limit) => selectCatalogRepository().getTestimonials(limit),
  getAllProductSlugs: () => selectCatalogRepository().getAllProductSlugs(),
  getAllCategorySlugs: () => selectCatalogRepository().getAllCategorySlugs(),
};
