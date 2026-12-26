import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { footerGroups, siteConfig } from "@/config/site";
import { buildFooterGroups } from "@/lib/catalog";
import { Footer } from "./footer";

describe("Footer", () => {
  it("renders dynamic shop links, policy links, and configured business name", () => {
    const groups = buildFooterGroups([
      {
        id: "c1",
        slug: "velvet-bags",
        name: "Velvet Bags",
        description: "Soft velvet",
        image: "",
        sortOrder: 1,
      },
    ]);
    render(<Footer groups={groups} />);

    expect(screen.getByRole("link", { name: "Velvet Bags" })).toHaveAttribute(
      "href",
      "/collections/velvet-bags",
    );

    const policies = footerGroups.find((group) => group.title === "Our policies");
    expect(policies).toBeDefined();
    for (const link of policies!.links) {
      expect(screen.getByRole("link", { name: link.label })).toHaveAttribute("href", link.href);
    }

    expect(screen.getByText(siteConfig.businessName, { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Payment arranged after order confirmation")).toBeInTheDocument();
    expect(screen.queryByText(/netbanking|wallets/i)).not.toBeInTheDocument();
  });
});
