import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import WishlistPage, { metadata } from "./page";

describe("wishlist/page", () => {
  it("sets noindex metadata and renders Your wishlist heading", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });

    render(<WishlistPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Your wishlist" })).toBeInTheDocument();
  });
});
