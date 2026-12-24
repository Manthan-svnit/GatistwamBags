import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import WishlistPage, { metadata } from "./page";

describe("wishlist/page", () => {
  it("sets noindex metadata and renders Your wishlist heading", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });

    const { container } = render(<WishlistPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Your wishlist" })).toBeInTheDocument();
    expectBasicA11y(container);
  });
});
