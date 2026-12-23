import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FilterOptions, MaterialGroup } from "@/lib/catalog";
import { FilterPanel } from "./filter-panel";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const sevenMaterials: FilterOptions = {
  total: 20,
  minPaise: 19900,
  maxPaise: 149900,
  materials: [
    { value: "Cotton" as MaterialGroup, count: 6 },
    { value: "Canvas" as MaterialGroup, count: 4 },
    { value: "Jute" as MaterialGroup, count: 3 },
    { value: "Other" as MaterialGroup, count: 2 },
    { value: "Linen" as unknown as MaterialGroup, count: 2 },
    { value: "Hemp" as unknown as MaterialGroup, count: 2 },
    { value: "Khadi" as unknown as MaterialGroup, count: 1 },
  ],
};

describe("FilterPanel", () => {
  it("renders details groups, hides Clear all when empty, shows Show more above 6 materials, and applies via Go", () => {
    pushMock.mockClear();
    const { container, rerender } = render(
      <FilterPanel
        basePath="/collections/all"
        state={{ sort: "featured", inStockOnly: false, page: 1 }}
        options={sevenMaterials}
        autoApply
      />,
    );

    expect(container.querySelectorAll("details")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Clear all" })).not.toBeInTheDocument();

    const showMore = screen.getByRole("button", { name: "Show more" });
    expect(showMore).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(showMore);
    expect(screen.getByText("Khadi")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    fireEvent.change(screen.getByLabelText("Min ₹"), { target: { value: "500" } });
    fireEvent.change(screen.getByLabelText("Max ₹"), { target: { value: "1000" } });
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(pushMock).toHaveBeenCalledWith("/collections/all?min=500&max=1000", { scroll: false });

    rerender(
      <FilterPanel
        basePath="/collections/all"
        state={{ sort: "featured", minRupees: 500, inStockOnly: false, page: 1 }}
        options={sevenMaterials}
        autoApply
      />,
    );
    expect(screen.getByRole("button", { name: "Clear all" })).toBeInTheDocument();
  });
});
