import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Testimonial } from "@/lib/catalog";
import { ReviewCard } from "./review-card";

const sampleReview: Testimonial = {
  id: "rev-fixed",
  productId: "prod-01",
  author: "Aditi R",
  rating: 5,
  title: "Sturdy daily tote",
  body: "Holds my laptop and bottle comfortably.",
  createdAt: "2026-11-12",
  verified: true,
  productName: "Everyday Canvas Tote",
  productSlug: "everyday-canvas-tote",
};

describe("ReviewCard", () => {
  it("renders author, verified label, formatted date, and product link", () => {
    render(<ReviewCard review={sampleReview} />);

    expect(screen.getByText("Aditi R")).toBeInTheDocument();
    expect(screen.getByText("Verified buyer")).toBeInTheDocument();
    expect(screen.getByText(/12 Nov 2026/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Everyday Canvas Tote" })).toHaveAttribute(
      "href",
      "/products/everyday-canvas-tote",
    );
  });
});
