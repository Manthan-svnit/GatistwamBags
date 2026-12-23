import { categories } from "./data/categories";
import { products } from "./data/products";
import { reviews } from "./data/reviews";
import { getPriceRange, isProductInStock } from "./helpers";
import type { Category, Product, Review } from "./types";

export type ProductSort = "featured" | "best-selling" | "price-asc" | "price-desc" | "newest";

export interface ListProductsOptions {
  categorySlug?: string;
  query?: string;
  sort?: ProductSort;
  minPaise?: number;
  maxPaise?: number;
  material?: string;
  inStockOnly?: boolean;
  isNew?: boolean;
  page?: number;
  pageSize?: number;
}

export interface ListProductsResult {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type Testimonial = Review & {
  productName: string;
  productSlug: string;
};

export interface CatalogRepository {
  getCategories(): Promise<Category[]>;
  getCategoryBySlug(slug: string): Promise<Category | null>;
  getProductBySlug(slug: string): Promise<Product | null>;
  listProducts(options?: ListProductsOptions): Promise<ListProductsResult>;
  getFeaturedProducts(limit?: number): Promise<Product[]>;
  getNewProducts(limit?: number): Promise<Product[]>;
  getBestSellers(limit?: number): Promise<Product[]>;
  getRelatedProducts(productId: string, limit?: number): Promise<Product[]>;
  getReviewsForProduct(productId: string): Promise<Review[]>;
  getTestimonials(limit?: number): Promise<Testimonial[]>;
  getAllProductSlugs(): Promise<string[]>;
  getAllCategorySlugs(): Promise<string[]>;
}

function getLowestPrice(product: Product): number {
  return getPriceRange(product).minPaise;
}

function sortProducts(items: Product[], sort: ProductSort): Product[] {
  const copy = [...items];

  switch (sort) {
    case "best-selling":
      return copy.sort((a, b) => {
        if (a.isBestSeller !== b.isBestSeller) return a.isBestSeller ? -1 : 1;
        if (b.rating.count !== a.rating.count) return b.rating.count - a.rating.count;
        return a.name.localeCompare(b.name);
      });
    case "price-asc":
      return copy.sort((a, b) => {
        const diff = getLowestPrice(a) - getLowestPrice(b);
        return diff !== 0 ? diff : a.name.localeCompare(b.name);
      });
    case "price-desc":
      return copy.sort((a, b) => {
        const diff = getLowestPrice(b) - getLowestPrice(a);
        return diff !== 0 ? diff : a.name.localeCompare(b.name);
      });
    case "newest":
      return copy.sort((a, b) => {
        const dateDiff = b.createdAt.localeCompare(a.createdAt);
        return dateDiff !== 0 ? dateDiff : a.name.localeCompare(b.name);
      });
    case "featured":
    default:
      return copy.sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }
}

class InMemoryCatalogRepository implements CatalogRepository {
  async getCategories(): Promise<Category[]> {
    return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    return categories.find((category) => category.slug === slug) ?? null;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    return products.find((product) => product.slug === slug) ?? null;
  }

  async listProducts(options: ListProductsOptions = {}): Promise<ListProductsResult> {
    const {
      categorySlug,
      query,
      sort = "featured",
      minPaise,
      maxPaise,
      material,
      inStockOnly,
      isNew,
      page = 1,
      pageSize = 12,
    } = options;

    const normalizedQuery = query?.trim().toLowerCase();
    const normalizedMaterial = material?.trim().toLowerCase();

    const filtered = products.filter((product) => {
      if (categorySlug && product.categorySlug !== categorySlug) return false;
      if (isNew !== undefined && product.isNew !== isNew) return false;
      if (inStockOnly && !isProductInStock(product)) return false;

      if (normalizedMaterial && !product.material.toLowerCase().includes(normalizedMaterial)) {
        return false;
      }

      const lowestPrice = getLowestPrice(product);
      if (minPaise !== undefined && lowestPrice < minPaise) return false;
      if (maxPaise !== undefined && lowestPrice > maxPaise) return false;

      if (normalizedQuery) {
        const haystack = [
          product.name,
          product.shortDescription,
          product.description,
          product.material,
          product.categorySlug,
          ...product.badges,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });

    const sorted = sortProducts(filtered, sort);
    const total = sorted.length;
    const safePageSize = Math.max(1, Math.floor(pageSize));
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, Math.floor(page)), totalPages);
    const start = (safePage - 1) * safePageSize;

    return {
      items: sorted.slice(start, start + safePageSize),
      total,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
    };
  }

  async getFeaturedProducts(limit = 8): Promise<Product[]> {
    return products.filter((product) => product.isFeatured).slice(0, Math.max(0, limit));
  }

  async getNewProducts(limit = 8): Promise<Product[]> {
    return sortProducts(
      products.filter((product) => product.isNew),
      "newest",
    ).slice(0, Math.max(0, limit));
  }

  async getBestSellers(limit = 8): Promise<Product[]> {
    return products.filter((product) => product.isBestSeller).slice(0, Math.max(0, limit));
  }

  async getRelatedProducts(productId: string, limit = 4): Promise<Product[]> {
    const target = products.find((product) => product.id === productId);
    const safeLimit = Math.max(0, limit);
    if (!target || safeLimit === 0) return [];

    const others = products.filter((product) => product.id !== productId);
    const sameCategory = others.filter((product) => product.categorySlug === target.categorySlug);
    const differentCategory = others.filter(
      (product) => product.categorySlug !== target.categorySlug,
    );

    return [...sameCategory, ...differentCategory].slice(0, safeLimit);
  }

  async getReviewsForProduct(productId: string): Promise<Review[]> {
    return reviews
      .filter((review) => review.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getTestimonials(limit = 3): Promise<Testimonial[]> {
    const safeLimit = Math.max(0, limit);
    if (safeLimit === 0) return [];

    const productsById = new Map(products.map((product) => [product.id, product]));
    const eligible = reviews
      .filter(
        (review) =>
          review.rating >= 4 && review.verified && review.body.length >= 40 && productsById.has(review.productId),
      )
      .sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        const dateDiff = b.createdAt.localeCompare(a.createdAt);
        if (dateDiff !== 0) return dateDiff;
        return a.id.localeCompare(b.id);
      });

    const seenProducts = new Set<string>();
    const results: Testimonial[] = [];

    for (const review of eligible) {
      if (seenProducts.has(review.productId)) continue;
      const product = productsById.get(review.productId);
      if (!product) continue;

      seenProducts.add(review.productId);
      results.push({
        ...review,
        productName: product.name,
        productSlug: product.slug,
      });

      if (results.length >= safeLimit) break;
    }

    return results;
  }

  async getAllProductSlugs(): Promise<string[]> {
    return products.map((product) => product.slug);
  }

  async getAllCategorySlugs(): Promise<string[]> {
    return categories.map((category) => category.slug);
  }
}

export const catalog: CatalogRepository = new InMemoryCatalogRepository();
