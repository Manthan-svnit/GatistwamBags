import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QuantityStepper } from "./quantity-stepper";

function ControlledStepper({ initial = 2, min = 1, max = 3 }) {
  const [value, setValue] = useState(initial);
  return <QuantityStepper value={value} onChange={setValue} min={min} max={max} />;
}

describe("QuantityStepper", () => {
  it("increments and decrements within bounds and disables buttons at limits", () => {
    render(<ControlledStepper initial={2} min={1} max={3} />);

    const dec = screen.getByRole("button", { name: "Decrease quantity" });
    const inc = screen.getByRole("button", { name: "Increase quantity" });

    expect(screen.getByText("2")).toHaveAttribute("aria-live", "polite");
    expect(dec).not.toBeDisabled();
    expect(inc).not.toBeDisabled();

    fireEvent.click(inc);
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(inc).toBeDisabled();

    fireEvent.click(inc);
    expect(screen.getByText("3")).toBeInTheDocument();

    fireEvent.click(dec);
    fireEvent.click(dec);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(dec).toBeDisabled();

    fireEvent.click(dec);
    expect(screen.getByText("1")).toBeInTheDocument();
  });
});
