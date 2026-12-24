import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import FaqPage, { metadata } from "./page";

describe("faq/page", () => {
  it("exports canonical metadata and renders FAQ heading", () => {
    expect(metadata.title).toBe("Frequently asked questions");
    expect(metadata.alternates?.canonical).toBe("/faq");

    const { container } = render(<FaqPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Frequently asked questions" }),
    ).toBeInTheDocument();
    expectBasicA11y(container);
  });
});
