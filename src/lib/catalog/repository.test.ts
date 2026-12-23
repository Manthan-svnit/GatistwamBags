import { describe, expect, it } from "vitest";
import { getPriceRange, isProductInStock } from "./helpers";
import { catalog } from "./repository";

describe("catalog repository", () => {
  it("returns categories sorted by sortOrder", async () => {
    const categories = await catalog.getCategories();
    expect(categories).toHaveLength(6);
    for (let i = 1; i < categories.length; i += 1) {
      expect(categories[i].sortOrder).toBeGreaterThanOrEqual(categories[i - 1].sortOrder);
    }
  });

  it("returns null for unknown category and product slugs", async () => {
    expect(await catalog.getCategoryBySlug("does-not-exist")).toBeNull();
    expect(await catalog.getProductBySlug("does-not-exist")).toBeNull();
  });

  it("filters by categorySlug", async () => {
    const result = await catalog.listProducts({ categorySlug: "jute-bags" });
    expect(result.items.length).toBeGreaterThanOrEqual(2);
    expect(result.items.every((p) => p.categorySlug === "jute-bags")).toBe(true);
  });

  it("matches text queries case-insensitively and returns none for gibberish", async () => {
    const match = await catalog.listProducts({ query: "EVERYDAY CANVAS" });
    expect(match.items.some((p) => p.slug === "everyday-canvas-tote")).toBe(true);

    const empty = await catalog.listProducts({ query: "zzxxyyqqnonexistent" });
    expect(empty.items).toHaveLength(0);
    expect(empty.total).toBe(0);
    expect(empty.totalPages).toBe(1);
  });

  it("supports all sort orders", async () => {
    const featured = await catalog.listProducts({ sort: "featured", pageSize: 20 });
    const firstNonFeatured = featured.items.findIndex((p) => !p.isFeatured);
    expect(featured.items.slice(firstNonFeatured).every((p) => !p.isFeatured)).toBe(true);

    const priceAsc = await catalog.listProducts({ sort: "price-asc", pageSize: 20 });
    for (let i = 1; i < priceAsc.items.length; i += 1) {
      expect(getPriceRange(priceAsc.items[i]).minPaise).toBeGreaterThanOrEqual(
        getPriceRange(priceAsc.items[i - 1]).minPaise,
      );
    }

    const priceDesc = await catalog.listProducts({ sort: "price-desc", pageSize: 20 });
    for (let i = 1; i < priceDesc.items.length; i += 1) {
      expect(getPriceRange(priceDesc.items[i]).minPaise).toBeLessThanOrEqual(
        getPriceRange(priceDesc.items[i - 1]).minPaise,
      );
    }

    const newest = await catalog.listProducts({ sort: "newest", pageSize: 20 });
    for (let i = 1; i < newest.items.length; i += 1) {
      expect(newest.items[i].createdAt.localeCompare(newest.items[i - 1].createdAt)).toBeLessThanOrEqual(0);
    }

    const bestSelling = await catalog.listProducts({ sort: "best-selling", pageSize: 20 });
    expect(bestSelling.items[0].isBestSeller).toBe(true);
  });

  it("filters by price range using the lowest variant price", async () => {
    const result = await catalog.listProducts({ minPaise: 50000, maxPaise: 70000, pageSize: 20 });
    expect(result.items.length).toBeGreaterThan(0);
    for (const product of result.items) {
      const { minPaise } = getPriceRange(product);
      expect(minPaise).toBeGreaterThanOrEqual(50000);
      expect(minPaise).toBeLessThanOrEqual(70000);
    }
    // prod-01 has Medium 69900 and Large 89900 -> included via lowest price 69900
    expect(result.items.some((p) => p.id === "prod-01")).toBe(true);
  });

  it("excludes sold-out products when inStockOnly is true", async () => {
    const all = await catalog.listProducts({ pageSize: 20 });
    const inStock = await catalog.listProducts({ inStockOnly: true, pageSize: 20 });

    expect(all.items.some((p) => !isProductInStock(p))).toBe(true);
    expect(inStock.items.every((p) => isProductInStock(p))).toBe(true);
    expect(inStock.total).toBeLessThan(all.total);
  });

  it("paginates accurately and clamps out-of-range pages", async () => {
    const page1 = await catalog.listProducts({ page: 1, pageSize: 5 });
    const page2 = await catalog.listProducts({ page: 2, pageSize: 5 });

    expect(page1.items).toHaveLength(5);
    expect(page2.items).toHaveLength(5);
    expect(page1.total).toBe(18);
    expect(page1.totalPages).toBe(4);
    expect(page1.items[0].id).not.toBe(page2.items[0].id);

    const lowClamped = await catalog.listProducts({ page: -3, pageSize: 5 });
    expect(lowClamped.page).toBe(1);

    const highClamped = await catalog.listProducts({ page: 99, pageSize: 5 });
    expect(highClamped.page).toBe(4);
    expect(highClamped.items).toHaveLength(3);
  });

  it("returns related products excluding the target product", async () => {
    const related = await catalog.getRelatedProducts("prod-01", 4);
    expect(related).toHaveLength(4);
    expect(related.some((p) => p.id === "prod-01")).toBe(false);
    // Same category (tote-bags) has 2 other items, so first 2 should be tote-bags
    expect(related[0].categorySlug).toBe("tote-bags");
    expect(related[1].categorySlug).toBe("tote-bags");
  });

  it("returns product reviews sorted newest first", async () => {
    const productReviews = await catalog.getReviewsForProduct("prod-01");
    expect(productReviews).toHaveLength(3);
    for (let i = 1; i < productReviews.length; i += 1) {
      expect(
        productReviews[i].createdAt.localeCompare(productReviews[i - 1].createdAt),
      ).toBeLessThanOrEqual(0);
    }
  });

  it("returns slugs and curated product lists", async () => {
    expect(await catalog.getAllProductSlugs()).toHaveLength(18);
    expect(await catalog.getAllCategorySlugs()).toHaveLength(6);
    expect((await catalog.getFeaturedProducts(3))).toHaveLength(3);
    expect((await catalog.getNewProducts(3))).toHaveLength(3);
    expect((await catalog.getBestSellers(3))).toHaveLength(3);
  });

  it("returns eligible verified testimonials with at most one per product in sorted order", async () => {
    const testimonials = await catalog.getTestimonials(3);
    expect(testimonials).toHaveLength(3);

    const productIds = new Set(testimonials.map((t) => t.productId));
    expect(productIds.size).toBe(testimonials.length);

    for (const item of testimonials) {
      expect(item.rating).toBeGreaterThanOrEqual(4);
      expect(item.verified).toBe(true);
      expect(item.body.length).toBeGreaterThanOrEqual(40);
      expect(item.productName.length).toBeGreaterThan(0);
      expect(item.productSlug.length).toBeGreaterThan(0);
    }

    for (let i = 1; i < testimonials.length; i += 1) {
      const prev = testimonials[i - 1];
      const curr = testimonials[i];
      if (prev.rating !== curr.rating) {
        expect(prev.rating).toBeGreaterThan(curr.rating);
      } else if (prev.createdAt !== curr.createdAt) {
        expect(prev.createdAt.localeCompare(curr.createdAt)).toBeGreaterThan(0);
      } else {
        expect(prev.id.localeCompare(curr.id)).toBeLessThan(0);
      }
    }

    const limited = await catalog.getTestimonials(2);
    expect(limited).toHaveLength(2);
  });

  it("computes scoped filter options accurately", async () => {
    const allOptions = await catalog.getFilterOptions({});
    expect(allOptions.total).toBe(18);
    expect(allOptions.materials.reduce((sum, m) => sum + m.count, 0)).toBe(18);
    expect(allOptions.minPaise).toBeLessThanOrEqual(allOptions.maxPaise);

    const juteScope = await catalog.getFilterOptions({ categorySlug: "jute-bags" });
    expect(juteScope.total).toBe(3);
    expect(juteScope.materials.reduce((sum, m) => sum + m.count, 0)).toBe(3);

    const newScope = await catalog.getFilterOptions({ isNew: true });
    expect(newScope.total).toBe(6);
    expect(newScope.materials.reduce((sum, m) => sum + m.count, 0)).toBe(6);

    const queryScope = await catalog.getFilterOptions({ query: "EVERYDAY" });
    expect(queryScope.total).toBeGreaterThan(0);

    const emptyScope = await catalog.getFilterOptions({ query: "zzxxyyqqnonexistent" });
    expect(emptyScope).toEqual({ materials: [], minPaise: 0, maxPaise: 0, total: 0 });
  });

  it("filters listProducts by derived material group case-insensitively", async () => {
    const jute = await catalog.listProducts({ material: "jute", pageSize: 20 });
    expect(jute.items.some((p) => p.id === "prod-09")).toBe(true);
    expect(jute.items.every((p) => p.material.toLowerCase().includes("jute"))).toBe(true);
  });

  it("returns products by ids preserving order, de-duplicating, and ignoring unknown ids", async () => {
    const result = await catalog.getProductsByIds(["prod-07", "unknown-id", "prod-01", "prod-07"]);
    expect(result.map((p) => p.id)).toEqual(["prod-07", "prod-01"]);
  });

  it("returns recent reviews newest first with product metadata and accurate review stats", async () => {
    const recent = await catalog.getRecentReviews(5);
    expect(recent).toHaveLength(5);
    for (const item of recent) {
      expect(item.productName.length).toBeGreaterThan(0);
      expect(item.productSlug.length).toBeGreaterThan(0);
    }
    for (let i = 1; i < recent.length; i += 1) {
      const prev = recent[i - 1];
      const curr = recent[i];
      if (prev.createdAt !== curr.createdAt) {
        expect(prev.createdAt.localeCompare(curr.createdAt)).toBeGreaterThan(0);
      } else {
        expect(prev.id.localeCompare(curr.id)).toBeLessThan(0);
      }
    }

    const all = await catalog.getRecentReviews(100);
    const stats = await catalog.getReviewStats();
    expect(stats.count).toBe(all.length);
    const expectedAvg =
      Math.round((all.reduce((sum, r) => sum + r.rating, 0) / all.length) * 10) / 10;
    expect(stats.average).toBe(expectedAvg);
  });
});
