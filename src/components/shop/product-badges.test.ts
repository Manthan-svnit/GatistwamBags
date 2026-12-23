import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog/data/products";
import type { Product } from "@/lib/catalog";
import { getBadgeLabel, getCardBadges } from "./product-badges";

function makeProduct(overrides: Partial<Product>): Product {
  return {
    id: "test-prod",
    slug: "test-prod",
    name: "Test Bag",
    shortDescription: "Test short description.",
    description: "Test longer description.",
    categorySlug: "tote-bags",
    images: [{ src: "/placeholders/bag-1.svg", alt: "Test bag" }],
    variants: [
      {
        id: "v1",
        sku: "TEST-1",
        label: "Natural",
        options: { color: "Natural" },
        pricePaise: 50000,
        stock: 10,
      },
    ],
    badges: [],
    material: "Cotton",
    dimensions: "30 x 30 cm",
    care: "Spot clean",
    rating: { average: 0, count: 0 },
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    createdAt: "2026-11-01",
    ...overrides,
  };
}

describe("product-badges", () => {
  it("returns only soldOut when out of stock", () => {
    const soldOut = products.find((p) => p.id === "prod-09")!;
    expect(getCardBadges(soldOut)).toEqual(["soldOut"]);
    expect(getBadgeLabel("soldOut", soldOut)).toBe("Sold out");
  });

  it("shows sale badge and formatted percentage when discounted", () => {
    const discounted = makeProduct({
      variants: [
        {
          id: "v1",
          sku: "TEST-SALE",
          label: "Natural",
          options: { color: "Natural" },
          pricePaise: 69900,
          mrpPaise: 99900,
          stock: 10,
        },
      ],
    });
    expect(getCardBadges(discounted)).toEqual(["sale"]);
    expect(getBadgeLabel("sale", discounted)).toBe("-30%");
  });

  it("shows lowStock when total stock is between 1 and 5", () => {
    const lowStock = makeProduct({
      variants: [
        {
          id: "v1",
          sku: "TEST-LOW",
          label: "Natural",
          options: { color: "Natural" },
          pricePaise: 50000,
          stock: 3,
        },
      ],
    });
    expect(getCardBadges(lowStock)).toEqual(["lowStock"]);
    expect(getBadgeLabel("lowStock", lowStock)).toBe("Only 3 left");
  });

  it("respects priority ordering and caps at two badges", () => {
    const allSignals = makeProduct({
      variants: [
        {
          id: "v1",
          sku: "TEST-ALL",
          label: "Natural",
          options: { color: "Natural" },
          pricePaise: 50000,
          mrpPaise: 75000,
          stock: 2,
        },
      ],
      isNew: true,
      badges: ["new", "handmade", "eco"],
    });
    expect(getCardBadges(allSignals)).toEqual(["sale", "lowStock"]);

    const newAndHandmade = makeProduct({
      isNew: true,
      badges: ["handmade", "eco"],
    });
    expect(getCardBadges(newAndHandmade)).toEqual(["new", "handmade"]);
    expect(getBadgeLabel("new", newAndHandmade)).toBe("New");
    expect(getBadgeLabel("handmade", newAndHandmade)).toBe("Handmade");
    expect(getBadgeLabel("eco", newAndHandmade)).toBe("Eco-friendly");
  });
});
