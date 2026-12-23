import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WishlistButton } from "./wishlist-button";

describe("WishlistButton", () => {
  it("toggles aria-pressed and aria-label on click", () => {
    render(<WishlistButton productId="prod-01" productName="Everyday Canvas Tote" />);

    const button = screen.getByRole("button", { name: "Add Everyday Canvas Tote to wishlist" });
    expect(button).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAttribute("aria-label", "Remove Everyday Canvas Tote from wishlist");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAttribute("aria-label", "Add Everyday Canvas Tote to wishlist");
  });
});
