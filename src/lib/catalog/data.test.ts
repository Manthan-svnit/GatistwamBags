import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { categories } from "./data/categories";
import { products } from "./data/products";
import { reviews } from "./data/reviews";
import { getPriceRange, isProductInStock } from "./helpers";
import { categorySchema, productSchema, reviewSchema } from "./types";

const publicDir = path.resolve(import.meta.dirname, "../../../public");

describe("catalog sample data integrity", () => {
  it("contains expected record counts", () => {
    expect(categories).toHaveLength(6);
    expect(products).toHaveLength(18);
    expect(reviews).toHaveLength(30);
  });

  it("validates every category, product, and review against its Zod schema", () => {
    for (const category of categories) {
      expect(() => categorySchema.parse(category)).not.toThrow();
    }
    for (const product of products) {
      expect(() => productSchema.parse(product)).not.toThrow();
    }
    for (const review of reviews) {
      expect(() => reviewSchema.parse(review)).not.toThrow();
    }
  });

  it("has unique IDs, slugs, and SKUs", () => {
    expect(new Set(categories.map((c) => c.id)).size).toBe(categories.length);
    expect(new Set(categories.map((c) => c.slug)).size).toBe(categories.length);
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
    expect(new Set(reviews.map((r) => r.id)).size).toBe(reviews.length);

    const allSkus = products.flatMap((p) => p.variants.map((v) => v.sku));
    expect(new Set(allSkus).size).toBe(allSkus.length);

    const allVariantIds = products.flatMap((p) => p.variants.map((v) => v.id));
    expect(new Set(allVariantIds).size).toBe(allVariantIds.length);
  });

  it("maintains valid category and product foreign keys", () => {
    const categorySlugs = new Set(categories.map((c) => c.slug));
    const productIds = new Set(products.map((p) => p.id));

    for (const product of products) {
      expect(categorySlugs.has(product.categorySlug)).toBe(true);
    }
    for (const review of reviews) {
      expect(productIds.has(review.productId)).toBe(true);
    }

    for (const category of categories) {
      const inCategory = products.filter((p) => p.categorySlug === category.slug);
      expect(inCategory.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("has valid variant pricing, MRP, and stock ranges", () => {
    for (const product of products) {
      for (const variant of product.variants) {
        expect(Number.isInteger(variant.pricePaise)).toBe(true);
        expect(variant.pricePaise).toBeGreaterThan(0);
        if (variant.mrpPaise !== undefined) {
          expect(Number.isInteger(variant.mrpPaise)).toBe(true);
          expect(variant.mrpPaise).toBeGreaterThan(variant.pricePaise);
        }
        expect(variant.stock).toBeGreaterThanOrEqual(0);
        expect(variant.stock).toBeLessThanOrEqual(25);
      }
    }
  });

  it("references image files that exist on disk under public/", () => {
    const paths = new Set<string>([
      ...categories.map((c) => c.image),
      ...products.flatMap((p) => p.images.map((img) => img.src)),
      "/placeholders/hero-placeholder.svg",
    ]);

    for (const imagePath of paths) {
      const absolute = path.join(publicDir, imagePath.replace(/^\//, ""));
      expect(fs.existsSync(absolute), `Missing asset: ${imagePath}`).toBe(true);
    }
  });

  it("uses only allowed Gatistwam colours and includes <title> in placeholder SVGs", () => {
    const allowedHex = new Set(["#FBF9FA", "#F8EFF4", "#F6D9E6", "#A01C5C", "#24215F", "#E3B9CE"]);
    const placeholderDir = path.join(publicDir, "placeholders");
    const svgFiles = fs.readdirSync(placeholderDir).filter((file) => file.endsWith(".svg"));

    expect(svgFiles).toHaveLength(15);

    for (const file of svgFiles) {
      const content = fs.readFileSync(path.join(placeholderDir, file), "utf8");
      expect(content, `${file} should contain <title>`).toContain("<title>");
      const hexes = content.match(/#[0-9A-Fa-f]{6}/g) ?? [];
      for (const hex of hexes) {
        expect(allowedHex.has(hex.toUpperCase()), `${file} uses disallowed colour ${hex}`).toBe(
          true,
        );
      }
    }
  });

  it("matches every product rating with its reviews (rounded to 1 decimal)", () => {
    for (const product of products) {
      const productReviews = reviews.filter((r) => r.productId === product.id);
      expect(product.rating.count).toBe(productReviews.length);

      if (productReviews.length === 0) {
        expect(product.rating.average).toBe(0);
      } else {
        const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
        const expectedAvg = Math.round((sum / productReviews.length) * 10) / 10;
        expect(product.rating.average).toBe(expectedAvg);
      }
    }
  });

  it("includes all required edge cases and flag minimums", () => {
    expect(products.some((p) => !isProductInStock(p))).toBe(true);
    expect(products.some((p) => p.variants.length === 1)).toBe(true);
    expect(products.some((p) => p.rating.count === 0)).toBe(true);
    expect(products.some((p) => p.images.length === 4)).toBe(true);
    expect(products.some((p) => getPriceRange(p).hasRange)).toBe(true);

    expect(products.filter((p) => p.isNew).length).toBeGreaterThanOrEqual(4);
    expect(products.filter((p) => p.isFeatured).length).toBeGreaterThanOrEqual(5);
    expect(products.filter((p) => p.isBestSeller).length).toBeGreaterThanOrEqual(5);
  });
});
