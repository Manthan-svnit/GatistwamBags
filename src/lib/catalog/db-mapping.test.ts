import { describe, expect, it } from "vitest";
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

const baseCategory: DbCategoryRow = {
  id: "cat-1",
  slug: "velvet-bags",
  name: "Velvet Bags",
  description: null,
  image_url: null,
  image_public_id: null,
  sort_order: 1,
  is_active: true,
  created_at: "2026-12-01T10:00:00.000Z",
  updated_at: "2026-12-01T10:00:00.000Z",
};

const baseProduct: DbProductRow = {
  id: "prod-1",
  slug: "royal-x-bag",
  name: "Royal X bag",
  category_id: "cat-1",
  short_description: null,
  description: null,
  material: null,
  dimensions: null,
  care: null,
  badges: ["handmade", "invalid-badge", "eco"],
  is_new: true,
  is_featured: true,
  is_best_seller: false,
  status: "published",
  created_at: "2026-12-10T08:30:00.000Z",
  updated_at: "2026-12-10T08:30:00.000Z",
};

const baseVariant: DbProductVariantRow = {
  id: "var-1",
  product_id: "prod-1",
  sku: null,
  label: null,
  color: "Green",
  size: "Large",
  price_paise: 20000,
  mrp_paise: 23000,
  stock: 5,
  sort_order: 2,
  is_active: true,
  created_at: "2026-12-10T08:30:00.000Z",
};

describe("db-mapping", () => {
  it("maps active categories with nullable fields and excludes inactive ones", () => {
    expect(mapDbCategory(baseCategory)).toEqual({
      id: "cat-1",
      slug: "velvet-bags",
      name: "Velvet Bags",
      description: "",
      image: "/placeholders/category-1.svg",
      sortOrder: 1,
    });
    expect(mapDbCategory({ ...baseCategory, is_active: false })).toBeNull();
  });

  it("maps approved reviews only and validates rating range", () => {
    const approved: DbReviewRow = {
      id: "rev-1",
      product_id: "prod-1",
      author: "Aditi R",
      rating: 5,
      title: null,
      body: "Soft fabric and sturdy stitching for everyday use.",
      verified: true,
      status: "approved",
      created_at: "2026-12-12T12:00:00Z",
    };

    expect(mapDbReview(approved)).toEqual({
      id: "rev-1",
      productId: "prod-1",
      author: "Aditi R",
      rating: 5,
      title: "",
      body: "Soft fabric and sturdy stitching for everyday use.",
      createdAt: "2026-12-12",
      verified: true,
    });

    expect(mapDbReview({ ...approved, status: "pending" })).toBeNull();
    expect(mapDbReview({ ...approved, status: "hidden" })).toBeNull();
    expect(mapDbReview({ ...approved, rating: 6 })).toBeNull();
  });

  it("maps a published product with nullable draft fields, no images, and integer paise", () => {
    const mapped = mapDbProduct(baseProduct, {
      categorySlugById: new Map([["cat-1", "velvet-bags"]]),
      images: [],
      variants: [
        baseVariant,
        {
          ...baseVariant,
          id: "var-2",
          sku: "GTW-RX-01",
          price_paise: 18000,
          mrp_paise: 18000, // not greater than price_paise -> dropped
          stock: 0,
          sort_order: 1,
        },
        {
          ...baseVariant,
          id: "var-inactive",
          is_active: false,
          price_paise: 9900,
        },
        {
          ...baseVariant,
          id: "var-unpriced",
          price_paise: null,
        },
      ],
      reviews: [
        {
          id: "r1",
          productId: "prod-1",
          author: "Asha K",
          rating: 5,
          title: "Great",
          body: "Very nice",
          createdAt: "2026-12-11",
          verified: true,
        },
        {
          id: "r2",
          productId: "prod-1",
          author: "Ravi P",
          rating: 4,
          title: "Good",
          body: "Good bag",
          createdAt: "2026-12-12",
          verified: true,
        },
      ],
    });

    expect(mapped).not.toBeNull();
    expect(mapped?.images).toEqual([]);
    expect(mapped?.categorySlug).toBe("velvet-bags");
    expect(mapped?.shortDescription).toBe("");
    expect(mapped?.badges).toEqual(["handmade", "eco"]);
    expect(mapped?.createdAt).toBe("2026-12-10");
    expect(mapped?.rating).toEqual({ average: 4.5, count: 2 });
    expect(mapped?.variants).toEqual([
      {
        id: "var-2",
        sku: "GTW-RX-01",
        label: "Green / Large",
        options: { color: "Green", size: "Large" },
        pricePaise: 18000,
        stock: 0,
      },
      {
        id: "var-1",
        sku: "royal-x-bag-v2",
        label: "Green / Large",
        options: { color: "Green", size: "Large" },
        pricePaise: 20000,
        mrpPaise: 23000,
        stock: 5,
      },
    ]);
  });

  it("sorts images by sort_order and falls back to product name when alt is null", () => {
    const images: DbProductImageRow[] = [
      {
        id: "img-2",
        product_id: "prod-1",
        public_id: "gatistwam/products/2",
        url: "https://res.cloudinary.com/demo/2.jpg",
        alt: null,
        sort_order: 2,
        created_at: "2026-12-10T00:00:00Z",
      },
      {
        id: "img-1",
        product_id: "prod-1",
        public_id: "gatistwam/products/1",
        url: "https://res.cloudinary.com/demo/1.jpg",
        alt: "Front view",
        sort_order: 1,
        created_at: "2026-12-10T00:00:00Z",
      },
    ];

    const mapped = mapDbProduct(
      { ...baseProduct, category_id: null },
      {
        categorySlugById: new Map(),
        images,
        variants: [baseVariant],
        reviews: [],
      },
    );

    expect(mapped?.categorySlug).toBe("uncategorized");
    expect(mapped?.images).toEqual([
      { src: "https://res.cloudinary.com/demo/1.jpg", alt: "Front view" },
      { src: "https://res.cloudinary.com/demo/2.jpg", alt: "Royal X bag" },
    ]);
  });

  it("excludes draft, archived, and incomplete (no active priced variant) products", () => {
    const deps = {
      categorySlugById: new Map([["cat-1", "velvet-bags"]]),
      images: [],
      variants: [baseVariant],
      reviews: [],
    };

    expect(mapDbProduct({ ...baseProduct, status: "draft" }, deps)).toBeNull();
    expect(mapDbProduct({ ...baseProduct, status: "archived" }, deps)).toBeNull();
    expect(mapDbProduct(baseProduct, { ...deps, variants: [] })).toBeNull();
    expect(
      mapDbProduct(baseProduct, {
        ...deps,
        variants: [{ ...baseVariant, price_paise: 0 }],
      }),
    ).toBeNull();
    expect(
      mapDbProduct(baseProduct, {
        ...deps,
        variants: [{ ...baseVariant, price_paise: null }],
      }),
    ).toBeNull();
  });
});
