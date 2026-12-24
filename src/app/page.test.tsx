import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import HomePage, { metadata } from "./page";

describe("HomePage", () => {
  it("exports canonical metadata and renders one h1, key headings, product links, and JSON-LD", async () => {
    expect(metadata.alternates?.canonical).toBe("/");

    const { container } = render(await HomePage());

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Gatistwam: handmade eco-friendly bags");

    expect(screen.getByRole("heading", { level: 2, name: "New arrivals" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Best sellers" })).toBeInTheDocument();

    const scripts = container.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(2);
    const parsed = Array.from(scripts).map((script) => JSON.parse(script.textContent ?? "{}"));
    const types = parsed.map((obj) => obj["@type"]);
    expect(types).toContain("Organization");
    expect(types).toContain("WebSite");
    for (const script of scripts) {
      expect(script.textContent).not.toContain("TODO(client)");
    }

    const productLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/products/"));
    expect(productLinks.length).toBeGreaterThan(0);

    expectBasicA11y(container);
  });
});
