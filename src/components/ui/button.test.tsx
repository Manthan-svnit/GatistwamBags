import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  it.each(["default", "outline", "ghost", "link", "buy", "destructive", "whatsapp"] as const)(
    "renders %s variant without crashing",
    (variant) => {
      render(<Button variant={variant}>{variant}</Button>);
      expect(screen.getByRole("button", { name: variant })).toBeInTheDocument();
    },
  );

  it("disables button, sets aria-busy, and keeps label visible when loading", () => {
    render(<Button loading>Add to bag</Button>);
    const button = screen.getByRole("button", { name: "Add to bag" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("svg")).toBeInTheDocument();
  });

  it("respects disabled prop", () => {
    render(<Button disabled>Sold out</Button>);
    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });

  it("renders a link when asChild is true", () => {
    render(
      <Button asChild>
        <a href="/shop">Shop bags</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Shop bags" });
    expect(link).toHaveAttribute("href", "/shop");
  });
});
