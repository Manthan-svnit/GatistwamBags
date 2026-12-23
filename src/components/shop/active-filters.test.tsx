import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ActiveFilters } from "./active-filters";

describe("ActiveFilters", () => {
  it("renders nothing when no filters are active", () => {
    const { container } = render(
      <ActiveFilters
        basePath="/collections/all"
        state={{ sort: "featured", inStockOnly: false, page: 1 }}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders single chip without Clear all link", () => {
    render(
      <ActiveFilters
        basePath="/collections/all"
        state={{ sort: "featured", maxRupees: 500, inStockOnly: false, page: 2 }}
      />,
    );

    expect(screen.getByRole("link", { name: "Remove filter: Under ₹500" })).toHaveAttribute(
      "href",
      "/collections/all",
    );
    expect(screen.queryByRole("link", { name: "Clear all" })).not.toBeInTheDocument();
  });

  it("renders multiple chips and Clear all link", () => {
    render(
      <ActiveFilters
        basePath="/search"
        state={{
          q: "tote",
          sort: "price-asc",
          minRupees: 500,
          maxRupees: 1000,
          material: "Cotton",
          inStockOnly: true,
          page: 2,
        }}
      />,
    );

    expect(screen.getByRole("link", { name: "Remove filter: ₹500 – ₹1,000" })).toHaveAttribute(
      "href",
      "/search?q=tote&sort=price-asc&material=Cotton&instock=1",
    );
    expect(screen.getByRole("link", { name: "Remove filter: Cotton" })).toHaveAttribute(
      "href",
      "/search?q=tote&sort=price-asc&min=500&max=1000&instock=1",
    );
    expect(screen.getByRole("link", { name: "Remove filter: In stock only" })).toHaveAttribute(
      "href",
      "/search?q=tote&sort=price-asc&min=500&max=1000&material=Cotton",
    );
    expect(screen.getByRole("link", { name: "Clear all" })).toHaveAttribute(
      "href",
      "/search?q=tote&sort=price-asc",
    );
  });
});
