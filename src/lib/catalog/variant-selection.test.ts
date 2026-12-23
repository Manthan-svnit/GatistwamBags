import { describe, expect, it } from "vitest";
import type { Product } from "./types";
import {
  findVariant,
  getDefaultSelection,
  getOptionGroups,
  isOptionAvailable,
  selectOption,
} from "./variant-selection";

function makeProduct(variants: Product["variants"]): Product {
  return {
    id: "test-prod",
    slug: "test-prod",
    name: "Test Bag",
    shortDescription: "Short desc.",
    description: "Long desc.",
    categorySlug: "tote-bags",
    images: [{ src: "/placeholders/bag-1.svg", alt: "Test bag" }],
    variants,
    badges: [],
    material: "Cotton",
    dimensions: "30 x 30 cm",
    care: "Spot clean",
    rating: { average: 0, count: 0 },
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    createdAt: "2026-11-01",
  };
}

describe("variant-selection", () => {
  it("handles single-variant and no-option products", () => {
    const single = makeProduct([
      {
        id: "v1",
        sku: "SKU-1",
        label: "Default",
        options: {},
        pricePaise: 19900,
        stock: 5,
      },
    ]);

    expect(getOptionGroups(single)).toEqual([]);
    expect(getDefaultSelection(single)).toEqual({});
    expect(findVariant(single, {})?.id).toBe("v1");
  });

  it("handles colour-only and size-only products", () => {
    const colorOnly = makeProduct([
      { id: "c1", sku: "C1", label: "Navy", options: { color: "Navy" }, pricePaise: 50000, stock: 0 },
      { id: "c2", sku: "C2", label: "Rose", options: { color: "Rose" }, pricePaise: 50000, stock: 4 },
    ]);

    expect(getOptionGroups(colorOnly)).toEqual([
      { key: "color", label: "Colour", values: ["Navy", "Rose"] },
    ]);
    expect(getDefaultSelection(colorOnly)).toEqual({ color: "Rose" });
    expect(isOptionAvailable(colorOnly, { color: "Rose" }, "color", "Navy")).toBe(false);
    expect(isOptionAvailable(colorOnly, { color: "Navy" }, "color", "Rose")).toBe(true);

    const sizeOnly = makeProduct([
      { id: "s1", sku: "S1", label: "Small", options: { size: "Small" }, pricePaise: 40000, stock: 3 },
      { id: "s2", sku: "S2", label: "Large", options: { size: "Large" }, pricePaise: 60000, stock: 2 },
    ]);

    expect(getOptionGroups(sizeOnly)).toEqual([
      { key: "size", label: "Size", values: ["Small", "Large"] },
    ]);
    expect(findVariant(sizeOnly, { size: "Large" })?.id).toBe("s2");
  });

  it("handles colour + size combinations and falls back when a combination does not exist", () => {
    const matrix = makeProduct([
      {
        id: "v-nat-m",
        sku: "NM",
        label: "Natural / Medium",
        options: { color: "Natural", size: "Medium" },
        pricePaise: 69900,
        stock: 5,
      },
      {
        id: "v-nat-l",
        sku: "NL",
        label: "Natural / Large",
        options: { color: "Natural", size: "Large" },
        pricePaise: 89900,
        stock: 2,
      },
      {
        id: "v-nav-m",
        sku: "VM",
        label: "Navy / Medium",
        options: { color: "Navy", size: "Medium" },
        pricePaise: 69900,
        stock: 4,
      },
    ]);

    expect(getOptionGroups(matrix)).toEqual([
      { key: "color", label: "Colour", values: ["Natural", "Navy"] },
      { key: "size", label: "Size", values: ["Medium", "Large"] },
    ]);

    expect(findVariant(matrix, { color: "Navy", size: "Large" })).toBeUndefined();
    expect(isOptionAvailable(matrix, { color: "Navy", size: "Medium" }, "size", "Large")).toBe(
      false,
    );

    // Selecting Large while Navy is active switches colour to Natural (only valid variant for Large)
    expect(selectOption(matrix, { color: "Navy", size: "Medium" }, "size", "Large")).toEqual({
      color: "Natural",
      size: "Large",
    });
  });

  it("handles sold-out product default selection", () => {
    const soldOut = makeProduct([
      { id: "v1", sku: "S1", label: "Natural", options: { color: "Natural" }, pricePaise: 39900, stock: 0 },
      { id: "v2", sku: "S2", label: "Navy", options: { color: "Navy" }, pricePaise: 39900, stock: 0 },
    ]);

    expect(getDefaultSelection(soldOut)).toEqual({ color: "Natural" });
    expect(isOptionAvailable(soldOut, { color: "Natural" }, "color", "Natural")).toBe(false);
    expect(isOptionAvailable(soldOut, { color: "Natural" }, "color", "Navy")).toBe(false);
  });
});
