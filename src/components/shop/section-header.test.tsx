import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionHeader } from "./section-header";

describe("SectionHeader", () => {
  it("renders title, subtitle, and link with default label", () => {
    render(
      <SectionHeader
        title="Featured bags"
        subtitle="Curated favourites for everyday carry."
        href="/collections/tote-bags"
      />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Featured bags" })).toBeInTheDocument();
    expect(screen.getByText("Curated favourites for everyday carry.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View all" })).toHaveAttribute(
      "href",
      "/collections/tote-bags",
    );
  });

  it("supports custom linkLabel and omits link when href is not provided", () => {
    const { rerender } = render(
      <SectionHeader title="New arrivals" href="/new" linkLabel="Shop new" />,
    );
    expect(screen.getByRole("link", { name: "Shop new" })).toHaveAttribute("href", "/new");

    rerender(<SectionHeader title="Only title" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
