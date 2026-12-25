import { describe, expect, it } from "vitest";
import type {
  DbCategoryRow,
  DbProductImageRow,
  DbProductRow,
  DbProductVariantRow,
  DbReviewRow,
} from "./db-mapping";
import { createSupabaseCatalogRepository, type SupabaseQueryClient } from "./supabase-source";

interface RecordedQuery {
  table: string;
  filters: Array<{ op: "eq" | "in"; column: string; value: unknown }>;
}

function createFakeClient(
  tables: Record<string, { data: unknown[] | null; error: { message: string } | null }>,
) {
  const recorded: RecordedQuery[] = [];

  const client: SupabaseQueryClient = {
    from(table: string) {
      const entry: RecordedQuery = { table, filters: [] };
      recorded.push(entry);

      const builder = {
        eq(column: string, value: string | boolean) {
          entry.filters.push({ op: "eq", column, value });
          return builder;
        },
        in(column: string, values: string[]) {
          entry.filters.push({ op: "in", column, value: values });
          return builder;
        },
        then<TResult1, TResult2>(
          onfulfilled?:
            | ((value: { data: unknown[] | null; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>)
            | null,
          onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
        ) {
          const result = tables[table] ?? { data: [], error: null };
          return Promise.resolve(result).then(onfulfilled, onrejected);
        },
      };

      return {
        select() {
          return builder as never;
        },
      };
    },
  };

  return { client, recorded };
}

const sampleCategories: DbCategoryRow[] = [
  {
    id: "cat-1",
    slug: "velvet-bags",
    name: "Velvet Bags",
    description: "Soft velvet bags",
    image_url: "https://res.cloudinary.com/demo/cat.jpg",
    image_public_id: "gatistwam/cat",
    sort_order: 2,
    is_active: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "cat-inactive",
    slug: "hidden-cat",
    name: "Hidden",
    description: null,
    image_url: null,
    image_public_id: null,
    sort_order: 1,
    is_active: false,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

const sampleProducts: DbProductRow[] = [
  {
    id: "prod-1",
    slug: "royal-x-bag",
    name: "Royal X bag",
    category_id: "cat-1",
    short_description: "Spacious velvet bag",
    description: "Soft everyday velvet bag",
    material: "Velvet",
    dimensions: "18 x 16 inch",
    care: null,
    badges: ["handmade"],
    is_new: true,
    is_featured: true,
    is_best_seller: false,
    status: "published",
    created_at: "2026-12-10T00:00:00Z",
    updated_at: "2026-12-10T00:00:00Z",
  },
  {
    id: "prod-draft",
    slug: "draft-bag",
    name: "Draft Bag",
    category_id: "cat-1",
    short_description: null,
    description: null,
    material: null,
    dimensions: null,
    care: null,
    badges: [],
    is_new: false,
    is_featured: false,
    is_best_seller: false,
    status: "draft",
    created_at: "2026-12-11T00:00:00Z",
    updated_at: "2026-12-11T00:00:00Z",
  },
  {
    id: "prod-no-images",
    slug: "cotton-carry-bag",
    name: "Cotton Carry Bag",
    category_id: null,
    short_description: "Reusable cotton bag",
    description: null,
    material: "Cotton",
    dimensions: null,
    care: null,
    badges: [],
    is_new: false,
    is_featured: false,
    is_best_seller: true,
    status: "published",
    created_at: "2026-12-12T00:00:00Z",
    updated_at: "2026-12-12T00:00:00Z",
  },
];

const sampleImages: DbProductImageRow[] = [
  {
    id: "img-1",
    product_id: "prod-1",
    public_id: "gatistwam/products/royal-x-bag-1",
    url: "https://res.cloudinary.com/demo/royal.jpg",
    alt: "Royal X bag photo",
    sort_order: 1,
    created_at: "2026-12-10T00:00:00Z",
  },
];

const sampleVariants: DbProductVariantRow[] = [
  {
    id: "var-1",
    product_id: "prod-1",
    sku: "GTW-RX-1",
    label: "Green / Large",
    color: "Green",
    size: "Large",
    price_paise: 20000,
    mrp_paise: 23000,
    stock: 4,
    sort_order: 1,
    is_active: true,
    created_at: "2026-12-10T00:00:00Z",
  },
  {
    id: "var-2",
    product_id: "prod-no-images",
    sku: "GTW-CC-1",
    label: "Off White",
    color: "Off White",
    size: null,
    price_paise: 3500,
    mrp_paise: null,
    stock: 10,
    sort_order: 1,
    is_active: true,
    created_at: "2026-12-12T00:00:00Z",
  },
];

const sampleReviews: DbReviewRow[] = [
  {
    id: "rev-1",
    product_id: "prod-1",
    author: "Aditi R",
    rating: 5,
    title: "Lovely",
    body: "Very sturdy stitching and soft velvet fabric for daily carry.",
    verified: true,
    status: "approved",
    created_at: "2026-12-14T00:00:00Z",
  },
  {
    id: "rev-pending",
    product_id: "prod-1",
    author: "Hidden User",
    rating: 1,
    title: "Pending",
    body: "Should never appear",
    verified: false,
    status: "pending",
    created_at: "2026-12-15T00:00:00Z",
  },
];

describe("SupabaseCatalogRepository", () => {
  it("applies published/active/approved filters in code and maps rows via shared engine", async () => {
    const { client, recorded } = createFakeClient({
      categories: { data: sampleCategories, error: null },
      products: { data: sampleProducts, error: null },
      product_images: { data: sampleImages, error: null },
      product_variants: { data: sampleVariants, error: null },
      reviews: { data: sampleReviews, error: null },
    });

    const repo = createSupabaseCatalogRepository(client);
    const categories = await repo.getCategories();
    expect(categories.map((c) => c.slug)).toEqual(["velvet-bags"]);

    const listed = await repo.listProducts({ sort: "price-asc" });
    expect(listed.items.map((p) => p.slug)).toEqual(["cotton-carry-bag", "royal-x-bag"]);
    expect(listed.items[0].images).toEqual([]);
    expect(listed.items[1].rating).toEqual({ average: 5, count: 1 });

    // Confirm query filters were applied in code
    expect(recorded.find((q) => q.table === "categories")?.filters).toContainEqual({
      op: "eq",
      column: "is_active",
      value: true,
    });
    expect(recorded.find((q) => q.table === "products")?.filters).toContainEqual({
      op: "eq",
      column: "status",
      value: "published",
    });
    expect(recorded.find((q) => q.table === "product_variants")?.filters).toContainEqual({
      op: "eq",
      column: "is_active",
      value: true,
    });
    expect(recorded.find((q) => q.table === "reviews")?.filters).toContainEqual({
      op: "eq",
      column: "status",
      value: "approved",
    });

    const filterOptions = await repo.getFilterOptions({});
    expect(filterOptions.total).toBe(2);
    expect(filterOptions.minPaise).toBe(3500);
    expect(filterOptions.maxPaise).toBe(20000);

    const testimonials = await repo.getTestimonials(3);
    expect(testimonials).toHaveLength(1);
    expect(testimonials[0].productSlug).toBe("royal-x-bag");

    const stats = await repo.getReviewStats();
    expect(stats).toEqual({ average: 5, count: 1 });
  });

  it("surfaces Supabase query errors instead of falling back to sample data", async () => {
    const { client } = createFakeClient({
      categories: { data: null, error: { message: "permission denied" } },
      products: { data: null, error: { message: "connection timeout" } },
      reviews: { data: [], error: null },
    });

    const repo = createSupabaseCatalogRepository(client);
    await expect(repo.getCategories()).rejects.toThrow(/categories.*permission denied/i);
    await expect(repo.listProducts()).rejects.toThrow(/categories|products/);
  });

  it("dedupes repeated reads when given a per-request cache wrapper and never returns sample reviews", async () => {
    const { client, recorded } = createFakeClient({
      categories: { data: sampleCategories, error: null },
      products: { data: sampleProducts, error: null },
      product_images: { data: sampleImages, error: null },
      product_variants: { data: sampleVariants, error: null },
      reviews: { data: [], error: null },
    });

    const singleFlightCache = <T extends (...args: never[]) => unknown>(fn: T): T => {
      let called = false;
      let cached: unknown;
      return ((...args: never[]) => {
        if (!called) {
          called = true;
          cached = fn(...args);
        }
        return cached;
      }) as T;
    };

    const repo = createSupabaseCatalogRepository(client, singleFlightCache);
    const [cats1, cats2, listed, testimonials, draftLookup] = await Promise.all([
      repo.getCategories(),
      repo.getCategories(),
      repo.listProducts(),
      repo.getTestimonials(3),
      repo.getProductBySlug("draft-bag"),
    ]);

    expect(cats1).toEqual(cats2);
    expect(listed.items).toHaveLength(2);
    expect(testimonials).toEqual([]);
    expect(draftLookup).toBeNull();
    expect(recorded.filter((q) => q.table === "categories")).toHaveLength(1);
    expect(recorded.filter((q) => q.table === "products")).toHaveLength(1);
    expect(recorded.filter((q) => q.table === "reviews")).toHaveLength(1);
  });
});
