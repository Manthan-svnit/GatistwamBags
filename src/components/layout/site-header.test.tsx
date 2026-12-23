import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { __resetCartStoreForTests, addItem } from "@/lib/cart/store";
import { cartUiStore } from "@/lib/cart/ui-store";
import { __resetWishlistStoreForTests, add as addWishlist } from "@/lib/wishlist/store";
import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
    __resetWishlistStoreForTests();
    cartUiStore.close();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
    __resetWishlistStoreForTests();
    cartUiStore.close();
  });

  it("shows stored cart and wishlist count badges and opens drawer when clicking cart", () => {
    addItem({ productId: "prod-01", variantId: "var-01-nat-m", quantity: 3 });
    addWishlist("prod-01");
    addWishlist("prod-02");

    render(<SiteHeader />);
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cart" }));
    expect(cartUiStore.getSnapshot()).toBe(true);
  });
});
