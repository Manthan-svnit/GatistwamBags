import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { whyItems } from "@/config/home";
import { WhyChooseUs } from "./why-choose-us";

describe("WhyChooseUs", () => {
  it("renders heading and all items", () => {
    render(<WhyChooseUs items={whyItems} />);

    expect(screen.getByRole("heading", { level: 2, name: "Why Gatistwam" })).toBeInTheDocument();
    for (const item of whyItems) {
      expect(screen.getByText(item.title)).toBeInTheDocument();
      expect(screen.getByText(item.text)).toBeInTheDocument();
    }
  });
});
