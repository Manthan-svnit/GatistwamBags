import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PolicyPage } from "@/components/shop/policy-page";
import { getPolicyBySlug } from "@/config/policies";
import { expectBasicA11y } from "@/test/a11y";
import { generateMetadata, generateStaticParams } from "./page";

describe("policies/[slug]/page", () => {
  it("generates static params for all four policies", async () => {
    const params = await generateStaticParams();
    expect(params.map((p) => p.slug).sort()).toEqual(["privacy", "returns", "shipping", "terms"]);
  });

  it("throws Next.js not-found error for unknown slug in generateMetadata", async () => {
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: "unknown-policy" }) }),
    ).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK|NEXT_NOT_FOUND/);
  });

  it("returns canonical metadata for a known policy slug", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "shipping" }),
    });
    expect(metadata.alternates?.canonical).toBe("/policies/shipping");
    expect(metadata.title).toBe("Shipping policy");
  });

  it("renders a policy page with one h1 and passes basic a11y", () => {
    const policy = getPolicyBySlug("shipping")!;
    const { container } = render(<PolicyPage policy={policy} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: policy.title })).toBeInTheDocument();
    expectBasicA11y(container);
  });

  it("injects admin site settings into policy copy", () => {
    const privacy = getPolicyBySlug("privacy", {
      businessName: "Gatistwam Bags LLP",
      address: "12 Craft Street, Ahmedabad",
      email: "care@gatistwam.in",
      phone: "+91 98765 43210",
      supportHours: "Mon-Sat 10am-6pm",
    })!;
    render(<PolicyPage policy={privacy} />);

    expect(screen.getByText(/Gatistwam Bags LLP/)).toBeInTheDocument();
    expect(screen.getByText(/12 Craft Street, Ahmedabad/)).toBeInTheDocument();
  });
});
