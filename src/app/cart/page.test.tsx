import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import CartPage, { metadata } from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("cart/page", () => {
  it("sets noindex metadata and renders Your cart h1", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });

    const { container } = render(<CartPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Your cart" })).toBeInTheDocument();
    expectBasicA11y(container);
  });
});
