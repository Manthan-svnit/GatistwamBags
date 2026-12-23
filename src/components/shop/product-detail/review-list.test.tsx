import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Review } from "@/lib/catalog";
import { ReviewList } from "./review-list";

const sevenReviews: Review[] = Array.from({ length: 7 }, (_, index) => ({
  id: `rev-${index + 1}`,
  productId: "prod-01",
  author: `Buyer ${index + 1}`,
  rating: 5,
  title: `Review title ${index + 1}`,
  body: "Well made cotton bag for daily carry.",
  createdAt: index === 0 ? "2026-11-12" : `2026-10-0${index}`,
  verified: index % 2 === 0,
}));

describe("ReviewList", () => {
  it("shows 5 reviews initially, formats dates, and expands to show all", () => {
    render(<ReviewList reviews={sevenReviews} />);

    expect(screen.getAllByRole("article")).toHaveLength(5);
    expect(screen.getByText(/12 Nov 2026/)).toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Show all 7 reviews" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);
    expect(screen.getAllByRole("article")).toHaveLength(7);
    expect(screen.getByRole("button", { name: "Show fewer reviews" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});
