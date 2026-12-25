import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __resetCartStoreForTests, addItem } from "@/lib/cart/store";
import { cartUiStore } from "@/lib/cart/ui-store";
import { CartDrawer } from "./cart-drawer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/cart/actions", () => ({
  resolveCartAction: vi.fn().mockResolvedValue({
    ok: true,
    summary: {
      lines: [],
      removed: [],
      itemCount: 0,
      subtotalPaise: 0,
      savingsPaise: 0,
      freeShippingThresholdPaise: 99900,
      amountToFreeShippingPaise: 99900,
      qualifiesForFreeShipping: false,
      canCheckout: false,
    },
  }),
}));

describe("CartDrawer", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
    cartUiStore.close();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
    cartUiStore.close();
  });

  it("opens via ui-store, displays count, and closes on Continue shopping", () => {
    addItem({ productId: "prod-01", variantId: "var-01-nat-m", quantity: 2 });
    cartUiStore.open();

    render(<CartDrawer />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Your cart (2)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Continue shopping" }));
    expect(cartUiStore.getSnapshot()).toBe(false);
  });
});
