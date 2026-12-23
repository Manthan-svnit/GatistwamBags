import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { products } from "@/lib/catalog/data/products";
import { ProductGallery } from "./product-gallery";

describe("ProductGallery", () => {
  const fourImageProduct = products.find((p) => p.id === "prod-01")!;

  it("renders thumbnails for 4 images, updates counter on click, and opens zoom dialog", () => {
    Element.prototype.scrollTo = vi.fn();

    render(<ProductGallery images={fourImageProduct.images} productName={fourImageProduct.name} />);

    expect(screen.getByText("1 / 4")).toBeInTheDocument();
    const thumb3 = screen.getByRole("button", { name: "Show image 3 of 4" });
    fireEvent.click(thumb3);

    expect(thumb3).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("3 / 4")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Zoom image" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("hides thumbnails and counter when there is only one image", () => {
    render(
      <ProductGallery
        images={[fourImageProduct.images[0]]}
        productName={fourImageProduct.name}
      />,
    );

    expect(screen.queryByRole("button", { name: /Show image/ })).not.toBeInTheDocument();
    expect(screen.queryByText("1 / 1")).not.toBeInTheDocument();
  });
});
