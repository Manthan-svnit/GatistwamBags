import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReviewsContent } from "@/components/shop/reviews-content";
import { metadata } from "./page";

describe("reviews/page", () => {
  it("exports canonical metadata and renders review cards", async () => {
    expect(metadata.title).toBe("Customer reviews | Gatistwam");
    expect(metadata.alternates?.canonical).toBe("/reviews");

    render(await ReviewsContent());
    expect(screen.getByRole("heading", { level: 1, name: "Customer reviews" })).toBeInTheDocument();
    expect(screen.getAllByRole("article").length).toBeGreaterThan(0);
  });
});
