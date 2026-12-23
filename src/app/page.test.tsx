import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("renders one h1, key section headings, and product links", async () => {
    render(await HomePage());

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Gatistwam: handmade eco-friendly bags");

    expect(screen.getByRole("heading", { level: 2, name: "New arrivals" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Best sellers" })).toBeInTheDocument();

    const productLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/products/"));
    expect(productLinks.length).toBeGreaterThan(0);
  });
});
