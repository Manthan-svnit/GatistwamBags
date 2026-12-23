import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/catalog";
import { Testimonials } from "./testimonials";

describe("Testimonials", () => {
  it("renders 3 cards with author names", async () => {
    const items = await catalog.getTestimonials(3);
    render(<Testimonials testimonials={items} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "What our customers say" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);

    for (const item of items) {
      expect(screen.getByText(item.author)).toBeInTheDocument();
      expect(screen.getByText(`Reviewed: ${item.productName}`)).toBeInTheDocument();
    }
  });

  it("renders nothing for an empty array", () => {
    const { container } = render(<Testimonials testimonials={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
