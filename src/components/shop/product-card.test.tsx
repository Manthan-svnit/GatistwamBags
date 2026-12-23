import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog/data/products";
import { ProductCard } from "./product-card";

describe("ProductCard", () => {
  const rangedProduct = products.find((p) => p.id === "prod-01")!;
  const soldOutProduct = products.find((p) => p.id === "prod-09")!;
  const singleVariantNoReviews = products.find((p) => p.id === "prod-12")!;

  it("renders name, product link, price, and From prefix for price-range product", () => {
    const { container } = render(<ProductCard product={rangedProduct} />);

    expect(screen.getByRole("link", { name: rangedProduct.name })).toHaveAttribute(
      "href",
      `/products/${rangedProduct.slug}`,
    );
    expect(screen.getByText("From")).toBeInTheDocument();
    expect(screen.getByText("₹699")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View options" })).toHaveAttribute(
      "href",
      `/products/${rangedProduct.slug}`,
    );
    expect(container.querySelectorAll('[data-slot="badge"]').length).toBeLessThanOrEqual(2);
  });

  it("shows Sold out disabled button for sold-out product", () => {
    render(<ProductCard product={soldOutProduct} />);

    const button = screen.getByRole("button", { name: "Sold out" });
    expect(button).toBeDisabled();
  });

  it("shows Add to cart for single-variant in-stock product and hides stars with spacer when no reviews", () => {
    const { container } = render(<ProductCard product={singleVariantNoReviews} />);

    expect(screen.getByRole("button", { name: "Add to cart" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Rated/ })).not.toBeInTheDocument();
    expect(container.querySelector(".h-5[aria-hidden='true']")).toBeInTheDocument();
  });

  it("renders handmade badge as a solid bg-card chip over the image", () => {
    const handmadeProduct = products.find((p) => p.id === "prod-03")!;
    render(<ProductCard product={handmadeProduct} />);
    const badge = screen.getByText("Handmade");
    expect(badge.className).toContain("bg-card");
  });

  it("omits action button and stars in compact variant", () => {
    render(<ProductCard product={rangedProduct} variant="compact" />);

    expect(screen.queryByRole("link", { name: "View options" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add to cart" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Rated/ })).not.toBeInTheDocument();
  });
});
