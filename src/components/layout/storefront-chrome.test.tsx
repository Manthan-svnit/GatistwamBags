import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StorefrontOnly } from "./storefront-chrome";

let mockPathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

describe("StorefrontOnly", () => {
  it("renders children on storefront routes", () => {
    mockPathname = "/";
    render(
      <StorefrontOnly>
        <p>Shop Header</p>
      </StorefrontOnly>,
    );
    expect(screen.getByText("Shop Header")).toBeInTheDocument();
  });

  it("hides children on /admin routes", () => {
    mockPathname = "/admin/login";
    render(
      <StorefrontOnly>
        <p>Shop Header</p>
      </StorefrontOnly>,
    );
    expect(screen.queryByText("Shop Header")).not.toBeInTheDocument();
  });
});
