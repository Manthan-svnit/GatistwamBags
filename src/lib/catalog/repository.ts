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

export type MaterialGroup = "Cotton" | "Canvas" | "Jute" | "Other";

export interface FilterScope {
  categorySlug?: string;
  query?: string;
  isNew?: boolean;
}

export interface FilterOptions {
  materials: { value: MaterialGroup; count: number }[];
  minPaise: number;
  maxPaise: number;
  total: number;
}

export function getMaterialGroup(material: string): MaterialGroup {
  const lower = material.toLowerCase();
  if (lower.includes("cotton")) return "Cotton";
  if (lower.includes("canvas")) return "Canvas";
  if (lower.includes("jute")) return "Jute";
  return "Other";
}

export interface CatalogRepository {
  getCategories(): Promise<Category[]>;
  getCategoryBySlug(slug: string): Promise<Category | null>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getProductsByIds(ids: string[]): Promise<Product[]>;
  listProducts(options?: ListProductsOptions): Promise<ListProductsResult>;
  getFilterOptions(scope?: FilterScope): Promise<FilterOptions>;
  getFeaturedProducts(limit?: number): Promise<Product[]>;
  getNewProducts(limit?: number): Promise<Product[]>;
  getBestSellers(limit?: number): Promise<Product[]>;
  getRelatedProducts(productId: string, limit?: number): Promise<Product[]>;
  getReviewsForProduct(productId: string): Promise<Review[]>;
  getRecentReviews(limit?: number): Promise<Testimonial[]>;
  getReviewStats(): Promise<{ average: number; count: number }>;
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

function matchesScope(product: Product, scope: FilterScope): boolean {
  if (scope.categorySlug && product.categorySlug !== scope.categorySlug) return false;
  if (scope.isNew !== undefined && product.isNew !== scope.isNew) return false;

  const normalizedQuery = scope.query?.trim().toLowerCase();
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

  async getProductsByIds(ids: string[]): Promise<Product[]> {
    const byId = new Map(products.map((product) => [product.id, product]));
    const seen = new Set<string>();
    const results: Product[] = [];

    for (const id of ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      const product = byId.get(id);
      if (product) {
        results.push(product);
      }
    }

    return results;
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

    const normalizedMaterial = material?.trim().toLowerCase();

    const filtered = products.filter((product) => {
      if (!matchesScope(product, { categorySlug, query, isNew })) return false;
      if (inStockOnly && !isProductInStock(product)) return false;

      if (
        normalizedMaterial &&
        getMaterialGroup(product.material).toLowerCase() !== normalizedMaterial
      ) {
        return false;
      }

      const lowestPrice = getLowestPrice(product);
      if (minPaise !== undefined && lowestPrice < minPaise) return false;
      if (maxPaise !== undefined && lowestPrice > maxPaise) return false;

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

  async getFilterOptions(scope: FilterScope = {}): Promise<FilterOptions> {
    const scoped = products.filter((product) => matchesScope(product, scope));
    if (scoped.length === 0) {
      return { materials: [], minPaise: 0, maxPaise: 0, total: 0 };
    }

    const materialCounts = new Map<MaterialGroup, number>();
    let minPaise = Number.POSITIVE_INFINITY;
    let maxPaise = 0;

    for (const product of scoped) {
      const group = getMaterialGroup(product.material);
      materialCounts.set(group, (materialCounts.get(group) ?? 0) + 1);

      const lowest = getLowestPrice(product);
      if (lowest < minPaise) minPaise = lowest;
      if (lowest > maxPaise) maxPaise = lowest;
    }

    const materials = Array.from(materialCounts.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.value.localeCompare(b.value);
      });

    return {
      materials,
      minPaise: Number.isFinite(minPaise) ? minPaise : 0,
      maxPaise,
      total: scoped.length,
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

  async getRecentReviews(limit = 24): Promise<Testimonial[]> {
    const safeLimit = Math.max(0, limit);
    if (safeLimit === 0) return [];

    const productsById = new Map(products.map((product) => [product.id, product]));
    return reviews
      .filter((review) => productsById.has(review.productId))
      .sort((a, b) => {
        const dateDiff = b.createdAt.localeCompare(a.createdAt);
        if (dateDiff !== 0) return dateDiff;
        return a.id.localeCompare(b.id);
      })
      .slice(0, safeLimit)
      .map((review) => {
        const product = productsById.get(review.productId)!;
        return {
          ...review,
          productName: product.name,
          productSlug: product.slug,
        };
      });
  }

  async getReviewStats(): Promise<{ average: number; count: number }> {
    const count = reviews.length;
    if (count === 0) {
      return { average: 0, count: 0 };
    }
    const sum = reviews.reduce((total, review) => total + review.rating, 0);
    return {
      average: Math.round((sum / count) * 10) / 10,
      count,
    };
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
