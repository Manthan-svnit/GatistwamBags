import { describe, expect, it } from "vitest";
import { freeShippingThresholdPaise } from "@/config/shop";
import { catalog } from "@/lib/catalog";
import { buildCartSummary } from "./summary";

describe("buildCartSummary", () => {
  it("returns empty summary for empty input", async () => {
    const summary = await buildCartSummary([], catalog);
    expect(summary.lines).toEqual([]);
    expect(summary.itemCount).toBe(0);
    expect(summary.subtotalPaise).toBe(0);
    expect(summary.qualifiesForFreeShipping).toBe(false);
    expect(summary.canCheckout).toBe(false);
  });

  it("computes totals, savings, and clamps quantities", async () => {
    // prod-01 var-01-nat-m: price 69900, mrp 89900, stock 14 (max 10)
    // prod-16 var-16-dlx: price 149900, mrp 179900, stock 5 (clamped to 5)
    const summary = await buildCartSummary(
      [
        { productId: "prod-01", variantId: "var-01-nat-m", quantity: 1 },
        { productId: "prod-16", variantId: "var-16-dlx", quantity: 8 },
      ],
      catalog,
    );

    expect(summary.itemCount).toBe(6);
    expect(summary.subtotalPaise).toBe(69900 + 149900 * 5);
    expect(summary.savingsPaise).toBe(20000 + 30000 * 5);
    expect(summary.lines[1].quantity).toBe(5);
    expect(summary.lines[1].quantityAdjusted).toBe(true);
    expect(summary.qualifiesForFreeShipping).toBe(true);
    expect(summary.amountToFreeShippingPaise).toBe(0);
    expect(summary.canCheckout).toBe(true);
  });

  it("excludes out-of-stock lines from totals and blocks checkout", async () => {
    const summary = await buildCartSummary(
      [
        { productId: "prod-01", variantId: "var-01-nat-m", quantity: 1 },
        { productId: "prod-09", variantId: "var-09-nat", quantity: 1 },
      ],
      catalog,
    );

    expect(summary.lines).toHaveLength(2);
    expect(summary.lines[1].status).toBe("out_of_stock");
    expect(summary.itemCount).toBe(1);
    expect(summary.subtotalPaise).toBe(69900);
    expect(summary.canCheckout).toBe(false);
  });

  it("places unknown product and unknown variant into removed", async () => {
    const summary = await buildCartSummary(
      [
        { productId: "no-product", variantId: "v1", quantity: 1 },
        { productId: "prod-01", variantId: "no-variant", quantity: 1 },
      ],
      catalog,
    );

    expect(summary.lines).toEqual([]);
    expect(summary.removed).toEqual([
      { productId: "no-product", variantId: "v1" },
      { productId: "prod-01", variantId: "no-variant" },
    ]);
  });

  it("handles free shipping threshold edges", async () => {
    // prod-18 var-18-s2 = 99900 (exactly at threshold)
    const exact = await buildCartSummary(
      [{ productId: "prod-18", variantId: "var-18-s2", quantity: 1 }],
      catalog,
    );
    expect(exact.subtotalPaise).toBe(freeShippingThresholdPaise);
    expect(exact.qualifiesForFreeShipping).toBe(true);
    expect(exact.amountToFreeShippingPaise).toBe(0);

    // prod-01 var-01-nat-m = 69900 (below threshold)
    const below = await buildCartSummary(
      [{ productId: "prod-01", variantId: "var-01-nat-m", quantity: 1 }],
      catalog,
    );
    expect(below.qualifiesForFreeShipping).toBe(false);
    expect(below.amountToFreeShippingPaise).toBe(30000);
  });
});
