import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProductDetailContent } from "@/components/shop/product-detail/product-detail-content";
import { expectBasicA11y } from "@/test/a11y";
import * as pageModule from "./page";
import { generateMetadata } from "./page";

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn() }),
  };
});

describe("products/[slug]/page", () => {
  it("does not export generateStaticParams so unknown, draft, or archived slugs 404 dynamically", () => {
    expect("generateStaticParams" in pageModule).toBe(false);
  });

  it("throws Next.js not-found error for unknown slug in generateMetadata", async () => {
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: "no-such-bag" }) }),
    ).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK|NEXT_NOT_FOUND/);
  });

  it("returns canonical metadata for a known slug", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "everyday-canvas-tote" }),
    });
    expect(metadata.alternates?.canonical).toBe("/products/everyday-canvas-tote");
    expect(metadata.title).toBe("Everyday Canvas Tote");
  });

  it("renders product heading and valid Product + BreadcrumbList JSON-LD", async () => {
    const { container } = render(await ProductDetailContent({ slug: "everyday-canvas-tote" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Everyday Canvas Tote" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expectBasicA11y(container);

    const scripts = container.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(2);

    const parsed = Array.from(scripts).map((script) => JSON.parse(script.textContent ?? "{}"));
    const types = parsed.map((obj) => obj["@type"]);
    expect(types).toContain("Product");
    expect(types).toContain("BreadcrumbList");
  });

  it("renders Sold out for twin-bottle-jute-carrier", async () => {
    render(await ProductDetailContent({ slug: "twin-bottle-jute-carrier" }));

    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });
});
