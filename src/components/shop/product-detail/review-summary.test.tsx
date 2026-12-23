import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { reviews } from "@/lib/catalog/data/reviews";
import { ReviewSummary } from "./review-summary";

describe("ReviewSummary", () => {
  it("computes distribution counts that sum to total reviews", () => {
    const productReviews = reviews.filter((r) => r.productId === "prod-01");
    render(<ReviewSummary reviews={productReviews} />);

    expect(screen.getByText("4.7")).toBeInTheDocument();
    expect(screen.getByText("Based on 3 reviews")).toBeInTheDocument();
    expect(screen.getByText("5 stars: 2 reviews")).toBeInTheDocument();
    expect(screen.getByText("4 stars: 1 review")).toBeInTheDocument();
    expect(screen.getByText("3 stars: 0 reviews")).toBeInTheDocument();
  });

  it("renders empty message when there are no reviews", () => {
    render(<ReviewSummary reviews={[]} />);

    expect(
      screen.getByText("No reviews yet. Reviews from verified buyers will appear here."),
    ).toBeInTheDocument();
  });
});
