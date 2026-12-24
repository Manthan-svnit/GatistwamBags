import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { categories } from "@/lib/catalog/data/categories";
import { expectBasicA11y } from "@/test/a11y";
import NotFound from "./not-found";

describe("not-found", () => {
  it("renders h1, search input named q, and every category name", async () => {
    const { container } = render(await NotFound());

    expect(
      screen.getByRole("heading", { level: 1, name: "We could not find that page" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelector('input[name="q"]')).toBeInTheDocument();

    for (const category of categories) {
      expect(screen.getByText(category.name)).toBeInTheDocument();
    }

    expectBasicA11y(container);
  });
});
