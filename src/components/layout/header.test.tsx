import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { navItems } from "@/config/site";
import { Header } from "./header";

describe("Header", () => {
  it("renders navigation links and hides badges at 0", () => {
    render(<Header cartCount={0} wishlistCount={0} />);

    for (const item of navItems) {
      expect(screen.getByRole("link", { name: item.label })).toHaveAttribute("href", item.href);
    }

    expect(screen.queryByText(/items in cart/)).not.toBeInTheDocument();
    expect(screen.queryByText(/items in wishlist/)).not.toBeInTheDocument();
  });

  it("displays count badges for 3 and 9+ above 9", () => {
    render(<Header cartCount={12} wishlistCount={3} />);

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("3 items in wishlist")).toHaveClass("sr-only");

    expect(screen.getByText("9+")).toBeInTheDocument();
    expect(screen.getByText("12 items in cart")).toHaveClass("sr-only");
  });
});
