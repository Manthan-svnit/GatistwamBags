import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogListing } from "./catalog-listing";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("CatalogListing", () => {
  it("renders products, filter panel, and toolbar for a category scope", async () => {
    render(
      await CatalogListing({
        basePath: "/collections/jute-bags",
        heading: "Jute Bags",
        description: "Structured jute carriers.",
        breadcrumbs: [{ label: "Home", href: "/" }, { label: "Jute Bags" }],
        scope: { categorySlug: "jute-bags" },
        searchParams: Promise.resolve({}),
        defaultSort: "featured",
        currentKey: "jute-bags",
      }),
    );

    expect(screen.getByRole("heading", { level: 1, name: "Jute Bags" })).toBeInTheDocument();
    expect(screen.getAllByLabelText("Sort by").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Price")).toBeInTheDocument();
    expect(screen.getByText("Showing 1-3 of 3 products")).toBeInTheDocument();
  });

  it("shows active filter chips for min/max and ignores invalid sort", async () => {
    render(
      await CatalogListing({
        basePath: "/collections/all",
        heading: "All products",
        breadcrumbs: [{ label: "Home", href: "/" }, { label: "All products" }],
        scope: {},
        searchParams: Promise.resolve({ min: "500", max: "1000", sort: "invalid" }),
        defaultSort: "featured",
        currentKey: "all",
      }),
    );

    expect(screen.getByRole("link", { name: "Remove filter: ₹500 – ₹1,000" })).toBeInTheDocument();
    for (const select of screen.getAllByLabelText("Sort by")) {
      expect(select).toHaveValue("featured");
    }
  });

  it("renders pagination when results exceed pageSize", async () => {
    render(
      await CatalogListing({
        basePath: "/collections/all",
        heading: "All products",
        breadcrumbs: [{ label: "Home", href: "/" }, { label: "All products" }],
        scope: {},
        searchParams: Promise.resolve({}),
        defaultSort: "featured",
        currentKey: "all",
        pageSize: 12,
      }),
    );

    expect(screen.getByText("Showing 1-12 of 18 products")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
  });

  it("renders empty state for a gibberish query", async () => {
    render(
      await CatalogListing({
        basePath: "/search",
        heading: "Results",
        breadcrumbs: [{ label: "Home", href: "/" }, { label: "Search" }],
        scope: { query: "zzxxyyqqnonexistent" },
        searchParams: Promise.resolve({ q: "zzxxyyqqnonexistent" }),
        defaultSort: "featured",
        emptyTitle: "No results found",
      }),
    );

    expect(screen.getByRole("heading", { name: "No results found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clear filters" })).toHaveAttribute(
      "href",
      "/search?q=zzxxyyqqnonexistent",
    );
  });
});
