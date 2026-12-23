import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { footerGroups, siteConfig } from "@/config/site";
import { Footer } from "./footer";

describe("Footer", () => {
  it("renders policy links and configured business name", () => {
    render(<Footer />);

    const policies = footerGroups.find((group) => group.title === "Our policies");
    expect(policies).toBeDefined();
    for (const link of policies!.links) {
      expect(screen.getByRole("link", { name: link.label })).toHaveAttribute("href", link.href);
    }

    expect(screen.getByText(siteConfig.businessName, { exact: false })).toBeInTheDocument();
  });
});
