import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogListing } from "@/components/shop/catalog-listing";
import { expectBasicA11y } from "@/test/a11y";
import * as pageModule from "./page";
import { generateMetadata } from "./page";

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => "/collections/all",
  };
});

describe("collections/[slug]/page", () => {
  it("does not export generateStaticParams so routes render dynamically", () => {
    expect("generateStaticParams" in pageModule).toBe(false);
  });

  it("throws Next.js not-found error for an unknown slug in generateMetadata", async () => {
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: "unknown-collection" }) }),
    ).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK|NEXT_NOT_FOUND/);
  });

  it("returns canonical metadata for a known slug", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "tote-bags" }),
    });

    expect(metadata.alternates?.canonical).toBe("/collections/tote-bags");
    expect(metadata.title).toBe("Tote Bags");
  });

  it("renders the all products collection with one h1 and passes basic a11y", async () => {
    const { container } = render(
      await CatalogListing({
        basePath: "/collections/all",
        heading: "All products",
        description: "Explore our full range of handmade cotton, canvas, and jute bags.",
        breadcrumbs: [{ label: "Home", href: "/" }, { label: "All products" }],
        scope: {},
        searchParams: Promise.resolve({}),
        defaultSort: "featured",
        currentKey: "all",
      }),
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expectBasicA11y(container);
  });
});
