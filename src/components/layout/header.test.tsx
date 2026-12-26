import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { NavItem } from "@/config/site";
import { Header } from "./header";

const testNavItems: NavItem[] = [
  { label: "New Arrivals", href: "/new" },
  { label: "Velvet Bags", href: "/collections/velvet-bags" },
  { label: "Reviews", href: "/reviews" },
];

describe("Header", () => {
  it("renders navigation links and hides badges at 0", () => {
    render(<Header navItems={testNavItems} cartCount={0} wishlistCount={0} />);

    for (const item of testNavItems) {
      expect(screen.getByRole("link", { name: item.label })).toHaveAttribute("href", item.href);
    }

    expect(screen.queryByText(/items in cart/)).not.toBeInTheDocument();
    expect(screen.queryByText(/items in wishlist/)).not.toBeInTheDocument();
  });

  it("displays count badges for 3 and 9+ above 9", () => {
    render(<Header navItems={testNavItems} cartCount={12} wishlistCount={3} />);

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("3 items in wishlist")).toHaveClass("sr-only");

    expect(screen.getByText("9+")).toBeInTheDocument();
    expect(screen.getByText("12 items in cart")).toHaveClass("sr-only");
  });

  it("renders a visible account link to /account with a 44px tap target on mobile and desktop", () => {
    render(<Header navItems={testNavItems} />);

    const accountLink = screen.getByRole("link", { name: "Account" });
    expect(accountLink).toHaveAttribute("href", "/account");
    expect(accountLink).not.toHaveClass("hidden");
    expect(accountLink).toHaveClass("size-11");

    const logoLink = screen.getByRole("link", { name: "Gatistwam home" });
    expect(logoLink.querySelector("img")).toHaveAttribute("src", "/brand/logo-icon.svg");
  });
});
