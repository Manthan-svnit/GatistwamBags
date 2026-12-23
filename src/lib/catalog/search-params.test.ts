import { describe, expect, it } from "vitest";
import { buildListingHref, countActiveFilters, parseListingParams } from "./search-params";

describe("listing search params", () => {
  it("parses valid params and converts rupees to paise", () => {
    const parsed = parseListingParams(
      {
        q: "  canvas tote  ",
        sort: "price-asc",
        min: "500",
        max: "1000",
        material: "Cotton",
        instock: "1",
        page: "2",
      },
      { defaultSort: "featured" },
    );

    expect(parsed.state).toEqual({
      q: "canvas tote",
      sort: "price-asc",
      minRupees: 500,
      maxRupees: 1000,
      material: "Cotton",
      inStockOnly: true,
      page: 2,
    });
    expect(parsed.options).toEqual({
      query: "canvas tote",
      sort: "price-asc",
      minPaise: 50000,
      maxPaise: 100000,
      material: "Cotton",
      inStockOnly: true,
      page: 2,
      pageSize: 12,
    });
  });

  it("ignores invalid values without throwing and uses defaultSort", () => {
    const parsed = parseListingParams(
      {
        sort: "bogus",
        min: "-10",
        max: "abc",
        material: "x".repeat(41),
        instock: "yes",
        page: "1000",
        q: "   ",
      },
      { defaultSort: "newest" },
    );

    expect(parsed.state).toEqual({
      sort: "newest",
      inStockOnly: false,
      page: 1,
    });
    expect(parsed.options).toEqual({
      sort: "newest",
      page: 1,
      pageSize: 12,
    });
  });

  it("takes the first value when params are repeated", () => {
    const parsed = parseListingParams({
      sort: ["price-desc", "price-asc"],
      min: ["300", "900"],
      material: ["Jute", "Cotton"],
      page: ["3", "1"],
    });

    expect(parsed.state.sort).toBe("price-desc");
    expect(parsed.state.minRupees).toBe(300);
    expect(parsed.state.material).toBe("Jute");
    expect(parsed.state.page).toBe(3);
  });

  it("omits defaults, keeps stable param order, and resets page on filter changes", () => {
    const { state } = parseListingParams({
      page: "3",
      instock: "1",
      material: "Jute",
      max: "1000",
      min: "500",
      sort: "price-asc",
      q: "bag & pouch",
    });

    const href = buildListingHref("/search", state, { material: "Cotton" });
    expect(href).toBe("/search?q=bag+%26+pouch&sort=price-asc&min=500&max=1000&material=Cotton&instock=1");

    const cleared = buildListingHref(
      "/collections/all",
      state,
      undefined,
      ["minRupees", "maxRupees", "material", "inStockOnly", "q"],
    );
    expect(cleared).toBe("/collections/all?sort=price-asc");

    const defaultHref = buildListingHref("/collections/all", {
      sort: "featured",
      inStockOnly: false,
      page: 1,
    });
    expect(defaultHref).toBe("/collections/all");
  });

  it("round-trips parse then build cleanly", () => {
    const original = {
      q: "jute/canvas",
      sort: "newest",
      min: "200",
      max: "1500",
      material: "Jute",
      instock: "1",
      page: "2",
    };
    const first = parseListingParams(original, { defaultSort: "featured" });
    const href = buildListingHref("/search", first.state);
    const query = new URLSearchParams(href.split("?")[1]);
    const second = parseListingParams(Object.fromEntries(query.entries()), {
      defaultSort: "featured",
    });
    expect(second.state).toEqual(first.state);
  });

  it("counts active filters properly", () => {
    expect(
      countActiveFilters({ sort: "featured", inStockOnly: false, page: 1 }),
    ).toBe(0);
    expect(
      countActiveFilters({
        sort: "price-asc",
        q: "tote",
        page: 2,
        minRupees: 500,
        maxRupees: 1000,
        inStockOnly: false,
      }),
    ).toBe(1);
    expect(
      countActiveFilters({
        sort: "featured",
        minRupees: 500,
        material: "Cotton",
        inStockOnly: true,
        page: 1,
      }),
    ).toBe(3);
  });
});
