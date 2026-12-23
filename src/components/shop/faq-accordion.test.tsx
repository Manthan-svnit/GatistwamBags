import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { faqGroups } from "@/config/faq";
import { FaqAccordion } from "./faq-accordion";

describe("FaqAccordion", () => {
  it("renders every question text", () => {
    render(<FaqAccordion groups={faqGroups} />);

    for (const group of faqGroups) {
      for (const item of group.items) {
        expect(screen.getByText(item.question)).toBeInTheDocument();
      }
    }
  });
});
