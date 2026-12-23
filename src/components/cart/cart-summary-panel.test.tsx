import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EMPTY_CART_SUMMARY } from "@/lib/cart/types";
import { CartSummaryPanel } from "./cart-summary-panel";

describe("CartSummaryPanel", () => {
  it("shows subtotal, savings, and enabled checkout when canCheckout is true", () => {
    render(
      <CartSummaryPanel
        summary={{
          ...EMPTY_CART_SUMMARY,
          subtotalPaise: 129900,
          savingsPaise: 30000,
          itemCount: 1,
          canCheckout: true,
        }}
        onCheckout={vi.fn()}
      />,
    );

    expect(screen.getByText("₹1,299")).toBeInTheDocument();
    expect(screen.getByText("₹300")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Checkout" })).not.toBeDisabled();
  });

  it("disables checkout and shows explanation when sold-out line exists", () => {
    render(
      <CartSummaryPanel
        summary={{
          ...EMPTY_CART_SUMMARY,
          canCheckout: false,
          lines: [
            {
              productId: "p",
              variantId: "v",
              slug: "bag",
              name: "Bag",
              variantLabel: "Natural",
              image: { src: "/placeholders/bag-1.svg", alt: "Bag" },
              unitPricePaise: 39900,
              quantity: 1,
              maxQuantity: 0,
              status: "out_of_stock",
              quantityAdjusted: false,
            },
          ],
        }}
        onCheckout={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Checkout" })).toBeDisabled();
    expect(
      screen.getByText("Remove sold-out items to proceed to checkout."),
    ).toBeInTheDocument();
  });
});
