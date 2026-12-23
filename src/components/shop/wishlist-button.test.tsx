import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { __resetWishlistStoreForTests, getIds } from "@/lib/wishlist/store";
import { WishlistButton } from "./wishlist-button";

vi.mock("sonner", () => {
  const fn = vi.fn();
  return {
    toast: Object.assign(fn, {
      success: vi.fn(),
      info: vi.fn(),
      error: vi.fn(),
    }),
  };
});

describe("WishlistButton", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
  });

  it("toggles store, updates aria state, fires toasts, and supports Undo", () => {
    render(<WishlistButton productId="prod-01" productName="Everyday Canvas Tote" />);

    const button = screen.getByRole("button", { name: "Add Everyday Canvas Tote to wishlist" });
    expect(button).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAttribute("aria-label", "Remove Everyday Canvas Tote from wishlist");
    expect(getIds()).toEqual(["prod-01"]);
    expect(toast.success).toHaveBeenCalledWith("Saved to your wishlist");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(getIds()).toEqual([]);

    const toastCall = vi.mocked(toast).mock.calls[0];
    expect(toastCall[0]).toBe("Removed from your wishlist");
    const undoAction = (toastCall[1] as { action: { label: string; onClick: () => void } }).action;
    expect(undoAction.label).toBe("Undo");

    undoAction.onClick();
    expect(getIds()).toEqual(["prod-01"]);
  });
});
