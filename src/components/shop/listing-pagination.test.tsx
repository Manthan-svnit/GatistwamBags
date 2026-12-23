import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListingPagination } from "./listing-pagination";

describe("ListingPagination", () => {
  it("renders nothing when totalPages is 1 or less", () => {
    const { container } = render(
      <ListingPagination
        basePath="/collections/all"
        state={{ sort: "featured", inStockOnly: false, page: 1 }}
        totalPages={1}
        currentPage={1}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders links preserving state, marks current page, and shows ellipses", () => {
    render(
      <ListingPagination
        basePath="/collections/all"
        state={{ sort: "price-asc", material: "Cotton", inStockOnly: false, page: 5 }}
        totalPages={10}
        currentPage={5}
      />,
    );

    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "5" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute(
      "href",
      "/collections/all?sort=price-asc&material=Cotton&page=4",
    );
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/collections/all?sort=price-asc&material=Cotton&page=6",
    );
    expect(screen.getByRole("link", { name: "1" })).toHaveAttribute(
      "href",
      "/collections/all?sort=price-asc&material=Cotton",
    );
    expect(screen.getByRole("link", { name: "10" })).toHaveAttribute(
      "href",
      "/collections/all?sort=price-asc&material=Cotton&page=10",
    );
    expect(screen.getAllByText("…")).toHaveLength(2);
  });

  it("disables Previous on first page and Next on last page", () => {
    const { rerender } = render(
      <ListingPagination
        basePath="/new"
        state={{ sort: "newest", inStockOnly: false, page: 1 }}
        totalPages={3}
        currentPage={1}
        defaultSort="newest"
      />,
    );

    expect(screen.getByText("Previous").closest("[aria-disabled='true']")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toBeInTheDocument();

    rerender(
      <ListingPagination
        basePath="/new"
        state={{ sort: "newest", inStockOnly: false, page: 3 }}
        totalPages={3}
        currentPage={3}
        defaultSort="newest"
      />,
    );

    expect(screen.getByRole("link", { name: "Previous" })).toBeInTheDocument();
    expect(screen.getByText("Next").closest("[aria-disabled='true']")).toBeInTheDocument();
  });
});
