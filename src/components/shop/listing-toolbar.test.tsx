import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListingToolbar } from "./listing-toolbar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("ListingToolbar", () => {
  it("displays Showing 1-12 of 18 products text", () => {
    render(
      <ListingToolbar
        basePath="/collections/all"
        state={{ sort: "featured", inStockOnly: false, page: 1 }}
        options={{ materials: [], minPaise: 19900, maxPaise: 149900, total: 18 }}
        total={18}
        from={1}
        to={12}
        activeFilterCount={2}
      />,
    );

    expect(screen.getByText("Showing 1-12 of 18 products")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Filters/ })).toHaveTextContent("2");

    const selects = screen.getAllByLabelText("Sort by");
    expect(selects.some((el) => el.className.includes("lg:h-10"))).toBe(true);
  });
});
