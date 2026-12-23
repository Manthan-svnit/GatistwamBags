import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { policies } from "@/config/policies";
import { PolicyPage } from "./policy-page";

describe("PolicyPage", () => {
  it("renders title, TOC link for each section, Last updated, and contact link", () => {
    const policy = policies[0];
    render(<PolicyPage policy={policy} />);

    expect(screen.getByRole("heading", { level: 1, name: policy.title })).toBeInTheDocument();
    expect(screen.getByText(/Last updated:/)).toBeInTheDocument();
    const contactLinks = screen.getAllByRole("link", { name: "Contact us" });
    expect(contactLinks.some((link) => link.getAttribute("href") === "/contact")).toBe(true);

    const toc = screen.getByRole("navigation", { name: "On this page" });
    for (const section of policy.sections) {
      const link = toc.querySelector(`a[href="#${section.id}"]`);
      expect(link, `Missing TOC link for #${section.id}`).not.toBeNull();
    }
  });
});
