import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import AboutPage, { metadata } from "./page";

describe("about/page", () => {
  it("exports canonical metadata and renders one h1", () => {
    expect(metadata.title).toBe("About Gatistwam");
    expect(metadata.alternates?.canonical).toBe("/about");

    const { container } = render(<AboutPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "About Gatistwam" })).toBeInTheDocument();
    expectBasicA11y(container);
  });
});
