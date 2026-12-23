import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormField } from "./form-field";
import { Input } from "./input";

describe("FormField", () => {
  it("links label to control and shows hint", () => {
    render(
      <FormField label="Full name" htmlFor="full-name" hint="As printed on your address">
        {(controlProps) => <Input {...controlProps} />}
      </FormField>,
    );

    const input = screen.getByLabelText("Full name");
    const hint = screen.getByText("As printed on your address");
    expect(input).toHaveAttribute("aria-describedby", hint.id);
  });

  it("shows error with role alert and marks control invalid", () => {
    render(
      <FormField label="Email" htmlFor="email" error="Enter a valid email" required>
        {(controlProps) => <Input type="email" {...controlProps} />}
      </FormField>,
    );

    const input = screen.getByLabelText(/Email/);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Enter a valid email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", alert.id);
  });
});
