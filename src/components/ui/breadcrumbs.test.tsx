import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Breadcrumbs } from "./breadcrumbs";

describe("Breadcrumbs", () => {
  it("renders links, separators, and current page item", () => {
    render(
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Tote Bags", href: "/collections/tote-bags" },
          { label: "Everyday Canvas Tote" },
        ]}
      />,
    );

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Tote Bags" })).toHaveAttribute(
      "href",
      "/collections/tote-bags",
    );
    expect(screen.getByText("Everyday Canvas Tote")).toHaveAttribute("aria-current", "page");
  });
});
