import { categories } from "./data/categories";
import { products } from "./data/products";
import { reviews } from "./data/reviews";
import {
  getBestSellersFromList,
  getFeaturedProductsFromList,
  getFilterOptionsFromList,
  getMaterialGroup,
  getNewProductsFromList,
  getProductsByIdsFromList,
  getRecentReviewsFromList,
  getRelatedProductsFromList,
  getReviewsForProductFromList,
  getReviewStatsFromList,
  getTestimonialsFromList,
  listProductsFromList,
  sortCategories,
  type CatalogRepository,
  type FilterOptions,
  type FilterScope,
  type ListProductsOptions,
  type ListProductsResult,
  type MaterialGroup,
  type ProductSort,
  type Testimonial,
} from "./engine";
import type { Category, Product, Review } from "./types";

export { getMaterialGroup };
export type {
  CatalogRepository,
  FilterOptions,
  FilterScope,
  ListProductsOptions,
  ListProductsResult,
  MaterialGroup,
  ProductSort,
  Testimonial,
};

class InMemoryCatalogRepository implements CatalogRepository {
  async getCategories(): Promise<Category[]> {
    return sortCategories(categories);
  }

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    return categories.find((category) => category.slug === slug) ?? null;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    return products.find((product) => product.slug === slug) ?? null;
  }

  async getProductsByIds(ids: string[]): Promise<Product[]> {
    return getProductsByIdsFromList(products, ids);
  }

  async listProducts(options: ListProductsOptions = {}): Promise<ListProductsResult> {
    return listProductsFromList(products, options);
  }

  async getFilterOptions(scope: FilterScope = {}): Promise<FilterOptions> {
    return getFilterOptionsFromList(products, scope);
  }

  async getFeaturedProducts(limit = 8): Promise<Product[]> {
    return getFeaturedProductsFromList(products, limit);
  }

  async getNewProducts(limit = 8): Promise<Product[]> {
    return getNewProductsFromList(products, limit);
  }

  async getBestSellers(limit = 8): Promise<Product[]> {
    return getBestSellersFromList(products, limit);
  }

  async getRelatedProducts(productId: string, limit = 4): Promise<Product[]> {
    return getRelatedProductsFromList(products, productId, limit);
  }

  async getReviewsForProduct(productId: string): Promise<Review[]> {
    return getReviewsForProductFromList(reviews, productId);
  }

  async getRecentReviews(limit = 24): Promise<Testimonial[]> {
    return getRecentReviewsFromList(products, reviews, limit);
  }

  async getReviewStats(): Promise<{ average: number; count: number }> {
    return getReviewStatsFromList(reviews);
  }

  async getTestimonials(limit = 3): Promise<Testimonial[]> {
    return getTestimonialsFromList(products, reviews, limit);
  }

  async getAllProductSlugs(): Promise<string[]> {
    return products.map((product) => product.slug);
  }

  async getAllCategorySlugs(): Promise<string[]> {
    return categories.map((category) => category.slug);
  }
}

export const sampleCatalog: CatalogRepository = new InMemoryCatalogRepository();
export const catalog: CatalogRepository = sampleCatalog;
