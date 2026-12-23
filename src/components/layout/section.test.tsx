import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Section } from "./section";

describe("Section", () => {
  it("renders children and id attribute", () => {
    const { container } = render(
      <Section id="featured" tone="tint">
        <p>Section content</p>
      </Section>,
    );

    const section = container.querySelector("section");
    expect(section).toHaveAttribute("id", "featured");
    expect(section).toHaveClass("bg-secondary");
    expect(screen.getByText("Section content")).toBeInTheDocument();
  });
});
