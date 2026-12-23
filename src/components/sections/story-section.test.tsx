import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { story } from "@/config/home";
import { StorySection } from "./story-section";

describe("StorySection", () => {
  it("renders story content and CTA link", () => {
    render(<StorySection story={story} />);

    expect(screen.getByRole("heading", { level: 2, name: story.title })).toBeInTheDocument();
    for (const paragraph of story.paragraphs) {
      expect(screen.getByText(paragraph)).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: story.ctaLabel })).toHaveAttribute(
      "href",
      story.ctaHref,
    );
  });
});
