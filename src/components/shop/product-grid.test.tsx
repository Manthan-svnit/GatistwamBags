import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog/data/products";
import { ProductGrid } from "./product-grid";

describe("ProductGrid", () => {
  it("renders N list items", () => {
    const subset = products.slice(0, 4);
    render(<ProductGrid products={subset} aria-label="Featured grid" />);

    expect(screen.getByRole("list", { name: "Featured grid" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("renders empty state for an empty product list", () => {
    render(<ProductGrid products={[]} />);

    expect(screen.getByRole("heading", { name: "No products found" })).toBeInTheDocument();
    expect(screen.getByText("Try changing your filters.")).toBeInTheDocument();
  });

  it("applies listing density grid classes", () => {
    render(<ProductGrid products={products.slice(0, 2)} density="listing" aria-label="Listing" />);
    const list = screen.getByRole("list", { name: "Listing" });
    expect(list.className).toContain("xl:grid-cols-4");
    expect(list.className).toContain("md:gap-5");
  });
});
