import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Price } from "./price";

describe("Price", () => {
  it("displays formatted INR selling price", () => {
    render(<Price amountInPaise={129900} />);
    expect(screen.getByText("₹1,299")).toBeInTheDocument();
  });

  it("shows struck MRP and discount pill when discounted", () => {
    render(<Price amountInPaise={129900} mrpInPaise={199900} />);
    expect(screen.getByText("₹1,299")).toBeInTheDocument();
    expect(screen.getByText("₹1,999")).toHaveClass("line-through");
    expect(screen.getByText(/Original price/)).toHaveClass("sr-only");
    expect(screen.getByText("-35%")).toBeInTheDocument();
  });

  it("omits discount pill when there is no discount", () => {
    render(<Price amountInPaise={129900} mrpInPaise={129900} />);
    expect(screen.queryByText(/-\d+%/)).not.toBeInTheDocument();
  });

  it("toggles the tax note", () => {
    const { rerender } = render(<Price amountInPaise={129900} />);
    expect(screen.queryByText("Inclusive of all taxes")).not.toBeInTheDocument();

    rerender(<Price amountInPaise={129900} showTaxNote />);
    expect(screen.getByText("Inclusive of all taxes")).toBeInTheDocument();
  });

  it("renders optional prefix before selling price", () => {
    render(<Price amountInPaise={69900} prefix="From" />);
    expect(screen.getByText("From")).toBeInTheDocument();
    expect(screen.getByText("₹699")).toBeInTheDocument();
  });

  it("hides discount pill when showDiscountPill is false", () => {
    render(<Price amountInPaise={129900} mrpInPaise={199900} showDiscountPill={false} />);
    expect(screen.getByText("₹1,999")).toHaveClass("line-through");
    expect(screen.queryByText("-35%")).not.toBeInTheDocument();
  });
});
