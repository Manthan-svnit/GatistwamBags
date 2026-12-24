import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReviewsContent } from "@/components/shop/reviews-content";
import { expectBasicA11y } from "@/test/a11y";
import { metadata } from "./page";

describe("reviews/page", () => {
  it("exports canonical metadata and renders review cards", async () => {
    expect(metadata.title).toBe("Customer reviews");
    expect(metadata.alternates?.canonical).toBe("/reviews");

    const { container } = render(await ReviewsContent());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Customer reviews" })).toBeInTheDocument();
    expect(screen.getAllByRole("article").length).toBeGreaterThan(0);
    expectBasicA11y(container);
  });
});
