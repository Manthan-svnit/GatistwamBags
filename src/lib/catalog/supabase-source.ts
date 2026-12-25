import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/server-env";
import {
  mapDbCategory,
  mapDbProduct,
  mapDbReview,
  type DbCategoryRow,
  type DbProductImageRow,
  type DbProductRow,
  type DbProductVariantRow,
  type DbReviewRow,
} from "./db-mapping";
import {
  getBestSellersFromList,
  getFeaturedProductsFromList,
  getFilterOptionsFromList,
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
  type Testimonial,
} from "./engine";
import type { Category, Product, Review } from "./types";

interface DbError {
  message: string;
}

interface DbQueryResult<T> {
  data: T[] | null;
  error: DbError | null;
}

interface DbSelectBuilder<T> extends PromiseLike<DbQueryResult<T>> {
  eq(column: string, value: string | boolean): DbSelectBuilder<T>;
  in(column: string, values: string[]): DbSelectBuilder<T>;
}

export interface SupabaseQueryClient {
  from(table: string): {
    select<T = unknown>(columns: string): DbSelectBuilder<T>;
  };
}

export type CacheWrapper = <T extends (...args: never[]) => unknown>(fn: T) => T;

const CATEGORY_COLUMNS =
  "id, slug, name, description, image_url, image_public_id, sort_order, is_active, created_at, updated_at";
const PRODUCT_COLUMNS =
  "id, slug, name, category_id, short_description, description, material, dimensions, care, badges, is_new, is_featured, is_best_seller, status, created_at, updated_at";
const IMAGE_COLUMNS = "id, product_id, public_id, url, alt, sort_order, created_at";
const VARIANT_COLUMNS =
  "id, product_id, sku, label, color, size, price_paise, mrp_paise, stock, sort_order, is_active, created_at";
const REVIEW_COLUMNS = "id, product_id, author, rating, title, body, verified, status, created_at";

function unwrap<T>(table: string, result: DbQueryResult<T>): T[] {
  if (result.error) {
    throw new Error(`Supabase query failed for "${table}": ${result.error.message}`);
  }
  return result.data ?? [];
}

function groupByProductId<T extends { product_id: string }>(rows: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const existing = map.get(row.product_id);
    if (existing) {
      existing.push(row);
    } else {
      map.set(row.product_id, [row]);
    }
  }
  return map;
}

export class SupabaseCatalogRepository implements CatalogRepository {
  private readonly fetchCategoriesMemo: () => Promise<Category[]>;
  private readonly fetchReviewsMemo: () => Promise<Review[]>;
  private readonly fetchCatalogueSnapshotMemo: () => Promise<{
    categories: Category[];
    products: Product[];
    reviews: Review[];
  }>;

  constructor(
    private readonly client: SupabaseQueryClient,
    cacheFn?: CacheWrapper,
  ) {
    const wrap = <T>(fn: () => Promise<T>): (() => Promise<T>) => (cacheFn ? cacheFn(fn) : fn);
    this.fetchCategoriesMemo = wrap(() => this.fetchCategoriesUncached());
    this.fetchReviewsMemo = wrap(() => this.fetchReviewsUncached());
    this.fetchCatalogueSnapshotMemo = wrap(() => this.fetchCatalogueSnapshotUncached());
  }

  private async fetchCategoriesUncached(): Promise<Category[]> {
    const result = await this.client
      .from("categories")
      .select<DbCategoryRow>(CATEGORY_COLUMNS)
      .eq("is_active", true);
    const rows = unwrap("categories", result);
    const mapped = rows
      .map(mapDbCategory)
      .filter((category): category is Category => category !== null);
    return sortCategories(mapped);
  }

  private async fetchReviewsUncached(): Promise<Review[]> {
    const result = await this.client
      .from("reviews")
      .select<DbReviewRow>(REVIEW_COLUMNS)
      .eq("status", "approved");
    const rows = unwrap("reviews", result);
    return rows.map(mapDbReview).filter((review): review is Review => review !== null);
  }

  private async fetchCatalogueSnapshotUncached(): Promise<{
    categories: Category[];
    products: Product[];
    reviews: Review[];
  }> {
    const [categories, productResult, reviews] = await Promise.all([
      this.fetchCategoriesMemo(),
      this.client
        .from("products")
        .select<DbProductRow>(PRODUCT_COLUMNS)
        .eq("status", "published"),
      this.fetchReviewsMemo(),
    ]);

    const productRows = unwrap("products", productResult).filter((row) => row.status === "published");
    if (productRows.length === 0) {
      return { categories, products: [], reviews };
    }

    const productIds = productRows.map((row) => row.id);
    const [imagesResult, variantsResult] = await Promise.all([
      this.client
        .from("product_images")
        .select<DbProductImageRow>(IMAGE_COLUMNS)
        .in("product_id", productIds),
      this.client
        .from("product_variants")
        .select<DbProductVariantRow>(VARIANT_COLUMNS)
        .eq("is_active", true)
        .in("product_id", productIds),
    ]);

    const imagesByProduct = groupByProductId(unwrap("product_images", imagesResult));
    const variantsByProduct = groupByProductId(
      unwrap("product_variants", variantsResult).filter((v) => v.is_active),
    );
    const reviewsByProduct = new Map<string, Review[]>();
    for (const review of reviews) {
      const existing = reviewsByProduct.get(review.productId);
      if (existing) {
        existing.push(review);
      } else {
        reviewsByProduct.set(review.productId, [review]);
      }
    }

    const categorySlugById = new Map(categories.map((cat) => [cat.id, cat.slug]));
    const products = productRows
      .map((row) =>
        mapDbProduct(row, {
          categorySlugById,
          images: imagesByProduct.get(row.id) ?? [],
          variants: variantsByProduct.get(row.id) ?? [],
          reviews: reviewsByProduct.get(row.id) ?? [],
        }),
      )
      .filter((product): product is Product => product !== null);

    return { categories, products, reviews };
  }

  private fetchCategories(): Promise<Category[]> {
    return this.fetchCategoriesMemo();
  }

  private fetchReviews(): Promise<Review[]> {
    return this.fetchReviewsMemo();
  }

  private fetchCatalogueSnapshot(): Promise<{
    categories: Category[];
    products: Product[];
    reviews: Review[];
  }> {
    return this.fetchCatalogueSnapshotMemo();
  }

  async getCategories(): Promise<Category[]> {
    return this.fetchCategories();
  }

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    const categories = await this.fetchCategories();
    return categories.find((category) => category.slug === slug) ?? null;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    const { products } = await this.fetchCatalogueSnapshot();
    return products.find((product) => product.slug === slug) ?? null;
  }

  async getProductsByIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const { products } = await this.fetchCatalogueSnapshot();
    return getProductsByIdsFromList(products, ids);
  }

  async listProducts(options?: ListProductsOptions): Promise<ListProductsResult> {
    const { products } = await this.fetchCatalogueSnapshot();
    return listProductsFromList(products, options);
  }

  async getFilterOptions(scope?: FilterScope): Promise<FilterOptions> {
    const { products } = await this.fetchCatalogueSnapshot();
    return getFilterOptionsFromList(products, scope);
  }

  async getFeaturedProducts(limit = 8): Promise<Product[]> {
    const { products } = await this.fetchCatalogueSnapshot();
    return getFeaturedProductsFromList(products, limit);
  }

  async getNewProducts(limit = 8): Promise<Product[]> {
    const { products } = await this.fetchCatalogueSnapshot();
    return getNewProductsFromList(products, limit);
  }

  async getBestSellers(limit = 8): Promise<Product[]> {
    const { products } = await this.fetchCatalogueSnapshot();
    return getBestSellersFromList(products, limit);
  }

  async getRelatedProducts(productId: string, limit = 4): Promise<Product[]> {
    const { products } = await this.fetchCatalogueSnapshot();
    return getRelatedProductsFromList(products, productId, limit);
  }

  async getReviewsForProduct(productId: string): Promise<Review[]> {
    const result = await this.client
      .from("reviews")
      .select<DbReviewRow>(REVIEW_COLUMNS)
      .eq("status", "approved")
      .eq("product_id", productId);
    const reviews = unwrap("reviews", result)
      .map(mapDbReview)
      .filter((review): review is Review => review !== null);
    return getReviewsForProductFromList(reviews, productId);
  }

  async getRecentReviews(limit = 24): Promise<Testimonial[]> {
    const { products, reviews } = await this.fetchCatalogueSnapshot();
    return getRecentReviewsFromList(products, reviews, limit);
  }

  async getReviewStats(): Promise<{ average: number; count: number }> {
    const reviews = await this.fetchReviews();
    return getReviewStatsFromList(reviews);
  }

  async getTestimonials(limit = 3): Promise<Testimonial[]> {
    const { products, reviews } = await this.fetchCatalogueSnapshot();
    return getTestimonialsFromList(products, reviews, limit);
  }

  async getAllProductSlugs(): Promise<string[]> {
    const { products } = await this.fetchCatalogueSnapshot();
    return products.map((product) => product.slug);
  }

  async getAllCategorySlugs(): Promise<string[]> {
    const categories = await this.fetchCategories();
    return categories.map((category) => category.slug);
  }
}

export function createSupabaseCatalogRepository(
  client?: SupabaseQueryClient,
  cacheFn?: CacheWrapper,
): CatalogRepository {
  if (client) {
    return new SupabaseCatalogRepository(client, cacheFn);
  }

  const env = getServerEnv();
  if (env.CATALOG_SOURCE !== "supabase") {
    throw new Error("Supabase catalog requested while CATALOG_SOURCE is not 'supabase'");
  }

  const supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return new SupabaseCatalogRepository(supabaseClient as unknown as SupabaseQueryClient, cacheFn);
}
