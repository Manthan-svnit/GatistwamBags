import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader } from "./page-header";

describe("PageHeader", () => {
  it("renders title, description, and breadcrumbs", () => {
    render(
      <PageHeader
        title="About"
        description="Our story"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "About" })).toBeInTheDocument();
    expect(screen.getByText("Our story")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
  });
});
