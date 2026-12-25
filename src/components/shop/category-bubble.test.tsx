import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { categories } from "@/lib/catalog/data/categories";
import { CategoryBubble, CategoryBubbleRow } from "./category-bubble";

describe("CategoryBubble", () => {
  it("links to the category collection path", () => {
    const category = categories[0];
    render(<CategoryBubble category={category} />);

    expect(screen.getByRole("link", { name: category.name })).toHaveAttribute(
      "href",
      `/collections/${category.slug}`,
    );
  });

  it("renders all categories inside CategoryBubbleRow", () => {
    render(<CategoryBubbleRow categories={categories} />);

    expect(screen.getByRole("navigation", { name: "Shop by category" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(categories.length);
  });

  it("falls back to placeholder image when category.image is empty", () => {
    const { container } = render(
      <CategoryBubble category={{ ...categories[0], image: "" }} />,
    );
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img?.getAttribute("src")).toContain("/placeholders/category-1.svg");
  });
});
