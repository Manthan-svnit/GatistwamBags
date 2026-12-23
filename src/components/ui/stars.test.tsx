import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Stars } from "./stars";

describe("Stars", () => {
  it("sets aria-label to Rated 4.5 out of 5", () => {
    render(<Stars rating={4.5} />);
    expect(screen.getByRole("img", { name: "Rated 4.5 out of 5" })).toBeInTheDocument();
  });

  it("renders review count in parentheses", () => {
    render(<Stars rating={4.5} count={26} />);
    expect(screen.getByText("(26)")).toBeInTheDocument();
  });

  it("renders nothing when rating and count are empty", () => {
    const { container: empty } = render(<Stars />);
    expect(empty).toBeEmptyDOMElement();

    const { container: zero } = render(<Stars rating={0} count={0} />);
    expect(zero).toBeEmptyDOMElement();
  });
});
