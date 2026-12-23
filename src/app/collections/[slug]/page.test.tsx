import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/catalog";
import { generateMetadata, generateStaticParams } from "./page";

describe("collections/[slug]/page", () => {
  it("generates static params for every category slug plus all", async () => {
    const categorySlugs = await catalog.getAllCategorySlugs();
    const params = await generateStaticParams();
    const slugs = params.map((p) => p.slug);

    expect(slugs).toContain("all");
    for (const slug of categorySlugs) {
      expect(slugs).toContain(slug);
    }
    expect(slugs).toHaveLength(categorySlugs.length + 1);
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
    expect(metadata.title).toBe("Tote Bags | Gatistwam");
  });
});
