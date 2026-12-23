import { describe, expect, it } from "vitest";
import { products } from "./data/products";
import {
  getDiscountPercentForProduct,
  getDisplayPrice,
  getPriceRange,
  getTotalStock,
  isProductInStock,
} from "./helpers";

describe("catalog helpers", () => {
  const rangedProduct = products.find((p) => p.id === "prod-01")!;
  const soldOutProduct = products.find((p) => p.id === "prod-09")!;
  const singleVariantProduct = products.find((p) => p.id === "prod-12")!;

  it("computes price range accurately", () => {
    expect(getPriceRange(rangedProduct)).toEqual({
      minPaise: 69900,
      maxPaise: 89900,
      hasRange: true,
    });

    expect(getPriceRange(singleVariantProduct)).toEqual({
      minPaise: 19900,
      maxPaise: 19900,
      hasRange: false,
    });
  });

  it("returns display price from the lowest-priced variant", () => {
    expect(getDisplayPrice(rangedProduct)).toEqual({
      pricePaise: 69900,
      mrpPaise: 89900,
    });

    expect(getDisplayPrice(singleVariantProduct)).toEqual({
      pricePaise: 19900,
    });
  });

  it("calculates stock status and total stock", () => {
    expect(isProductInStock(rangedProduct)).toBe(true);
    expect(getTotalStock(rangedProduct)).toBe(32);

    expect(isProductInStock(soldOutProduct)).toBe(false);
    expect(getTotalStock(soldOutProduct)).toBe(0);
  });

  it("calculates discount percent for a product", () => {
    expect(getDiscountPercentForProduct(rangedProduct)).toBe(22);
    expect(getDiscountPercentForProduct(singleVariantProduct)).toBe(0);
  });
});
