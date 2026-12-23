import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ResolvedCartLine } from "@/lib/cart/types";
import { CartLine } from "./cart-line";

const baseLine: ResolvedCartLine = {
  productId: "prod-01",
  variantId: "var-01-nat-m",
  slug: "everyday-canvas-tote",
  name: "Everyday Canvas Tote",
  variantLabel: "Natural / Medium",
  image: { src: "/placeholders/bag-1.svg", alt: "Canvas tote" },
  unitPricePaise: 69900,
  mrpPaise: 89900,
  quantity: 2,
  maxQuantity: 10,
  status: "ok",
  quantityAdjusted: false,
};

describe("CartLine", () => {
  it("renders line info, line total, and calls callbacks", () => {
    const onQty = vi.fn();
    const onRemove = vi.fn();

    render(<CartLine line={baseLine} onQuantityChange={onQty} onRemove={onRemove} />);

    expect(screen.getByRole("link", { name: "Everyday Canvas Tote" })).toHaveAttribute(
      "href",
      "/products/everyday-canvas-tote",
    );
    expect(screen.getByText("₹1,398")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(onQty).toHaveBeenCalledWith(3);

    fireEvent.click(screen.getByRole("button", { name: "Remove Everyday Canvas Tote from cart" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("shows sold-out warning and disables stepper when out of stock", () => {
    render(
      <CartLine
        line={{ ...baseLine, status: "out_of_stock", maxQuantity: 0 }}
        onQuantityChange={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(screen.getByText("Sold out. Remove it to continue.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
  });
});
