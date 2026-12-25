import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { categories } from "@/lib/catalog/data/categories";
import { CollectionHero } from "./collection-hero";

describe("CollectionHero", () => {
  it("renders heading, description, singular/plural count pill, chips, and current marker", () => {
    const { rerender, container } = render(
      <CollectionHero
        title="Tote Bags"
        description="Roomy canvas totes."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Tote Bags" }]}
        productCount={1}
        categories={categories}
        currentKey="tote-bags"
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Tote Bags" })).toBeInTheDocument();
    expect(screen.getByText("Roomy canvas totes.")).toBeInTheDocument();
    expect(screen.getByText("1 product")).toBeInTheDocument();
    expect(container.querySelector("img")).not.toBeInTheDocument();

    expect(screen.getByRole("link", { name: "All products" })).toHaveAttribute(
      "href",
      "/collections/all",
    );
    expect(screen.getByRole("link", { name: "New arrivals" })).toHaveAttribute("href", "/new");
    expect(screen.getByRole("link", { name: "Tote Bags" })).toHaveAttribute("aria-current", "page");

    rerender(
      <CollectionHero
        title="Tote Bags"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Tote Bags" }]}
        productCount={3}
        image={{ src: "/placeholders/category-1.svg", alt: "Tote bags" }}
        categories={categories}
        currentKey="all"
      />,
    );

    expect(screen.getByText("3 products")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All products" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    rerender(
      <CollectionHero
        title="Velvet Bags"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Velvet Bags" }]}
        productCount={2}
        image={{ src: "", alt: "Velvet Bags" }}
        categories={categories}
        currentKey="all"
      />,
    );
    expect(container.querySelector("img")?.getAttribute("src")).toContain(
      "/placeholders/category-1.svg",
    );
  });
});
