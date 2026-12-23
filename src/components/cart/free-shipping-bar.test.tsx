import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FreeShippingBar } from "./free-shipping-bar";

describe("FreeShippingBar", () => {
  it("hides when subtotal is 0", () => {
    const { container } = render(<FreeShippingBar subtotalPaise={0} thresholdPaise={99900} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows remaining amount and progressbar below threshold", () => {
    render(<FreeShippingBar subtotalPaise={69900} thresholdPaise={99900} />);

    expect(screen.getByText("Add ₹300 more for free shipping")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Free shipping progress" });
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "99900");
    expect(bar).toHaveAttribute("aria-valuenow", "69900");
  });

  it("shows unlocked text when at or above threshold", () => {
    render(<FreeShippingBar subtotalPaise={120000} thresholdPaise={99900} />);

    expect(screen.getByText("You have unlocked free shipping")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "99900");
  });
});
