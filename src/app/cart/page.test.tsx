import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CartPage, { metadata } from "./page";

describe("cart/page", () => {
  it("sets noindex metadata and renders Your cart h1", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });

    render(<CartPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Your cart" })).toBeInTheDocument();
  });
});
