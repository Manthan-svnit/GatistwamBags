import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FaqPage, { metadata } from "./page";

describe("faq/page", () => {
  it("exports canonical metadata and renders FAQ heading", () => {
    expect(metadata.title).toBe("Frequently asked questions | Gatistwam");
    expect(metadata.alternates?.canonical).toBe("/faq");

    render(<FaqPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Frequently asked questions" }),
    ).toBeInTheDocument();
  });
});
