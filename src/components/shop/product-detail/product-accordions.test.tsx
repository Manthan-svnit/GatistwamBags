import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog/data/products";
import { ProductAccordions } from "./product-accordions";

describe("ProductAccordions", () => {
  it("renders description expanded by default and all section triggers", () => {
    const product = products[0];
    render(<ProductAccordions product={product} />);

    expect(screen.getByText(product.description)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Material and care" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dimensions" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Shipping and returns" })).toBeInTheDocument();
  });
});
