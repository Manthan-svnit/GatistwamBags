import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveCartAction } from "@/lib/cart/actions";
import { __resetCartStoreForTests, addItem, getItems } from "@/lib/cart/store";
import { EMPTY_CART_SUMMARY, type CartSummary } from "@/lib/cart/types";
import { CartContents } from "./cart-contents";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/cart/actions", () => ({
  resolveCartAction: vi.fn(),
}));

const mockedAction = vi.mocked(resolveCartAction);

const oneLineSummary: CartSummary = {
  ...EMPTY_CART_SUMMARY,
  itemCount: 1,
  subtotalPaise: 69900,
  savingsPaise: 20000,
  amountToFreeShippingPaise: 30000,
  canCheckout: true,
  lines: [
    {
      productId: "prod-01",
      variantId: "var-01-nat-m",
      slug: "everyday-canvas-tote",
      name: "Everyday Canvas Tote",
      variantLabel: "Natural / Medium",
      image: { src: "/placeholders/bag-1.svg", alt: "Canvas tote" },
      unitPricePaise: 69900,
      mrpPaise: 89900,
      quantity: 1,
      maxQuantity: 10,
      status: "ok",
      quantityAdjusted: false,
    },
  ],
};

describe("CartContents", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
    mockedAction.mockReset();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
  });

  it("shows empty state when cart is empty", () => {
    render(<CartContents layout="page" />);

    expect(screen.getByRole("heading", { name: "Your cart is empty" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start shopping" })).toHaveAttribute(
      "href",
      "/collections/all",
    );
  });

  it("renders lines and updates store on quantity change and remove", async () => {
    addItem({ productId: "prod-01", variantId: "var-01-nat-m", quantity: 1 });
    mockedAction.mockResolvedValue({ ok: true, summary: oneLineSummary });

    render(<CartContents layout="page" />);

    expect(await screen.findByText("Everyday Canvas Tote")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(getItems()[0].quantity).toBe(2);

    fireEvent.click(screen.getByRole("button", { name: "Remove Everyday Canvas Tote from cart" }));
    expect(getItems()).toEqual([]);
  });

  it("shows error state and retries on click", async () => {
    addItem({ productId: "prod-01", variantId: "var-01-nat-m", quantity: 1 });
    mockedAction
      .mockResolvedValueOnce({ ok: false, error: "invalid" })
      .mockResolvedValueOnce({ ok: true, summary: oneLineSummary });

    render(<CartContents layout="page" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your cart. Please try again.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(screen.getByText("Everyday Canvas Tote")).toBeInTheDocument();
    });
  });
});
