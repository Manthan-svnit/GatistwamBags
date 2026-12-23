import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { products } from "@/lib/catalog/data/products";
import { ProductCarousel } from "./product-carousel";

describe("ProductCarousel", () => {
  it("renders all slides and scrolls when clicking Next", () => {
    const scrollByMock = vi.fn();
    Element.prototype.scrollBy = scrollByMock;

    const subset = products.slice(0, 5);
    render(<ProductCarousel products={subset} label="Featured carousel" />);

    expect(screen.getByRole("region", { name: "Featured carousel" })).toBeInTheDocument();
    expect(screen.getAllByRole("group")).toHaveLength(5);

    const prevButton = screen.getByRole("button", { name: "Previous products" });
    const nextButton = screen.getByRole("button", { name: "Next products" });
    expect(prevButton).toBeInTheDocument();
    expect(nextButton).toBeInTheDocument();

    // Force non-zero overflow so Next is enabled in jsdom
    const track = screen.getByRole("list");
    Object.defineProperty(track, "scrollWidth", { value: 1200, configurable: true });
    Object.defineProperty(track, "clientWidth", { value: 600, configurable: true });
    fireEvent.scroll(track);

    expect(nextButton).not.toBeDisabled();
    fireEvent.click(nextButton);
    expect(scrollByMock).toHaveBeenCalledTimes(1);
  });
});
