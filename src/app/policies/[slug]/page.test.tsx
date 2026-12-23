import { describe, expect, it } from "vitest";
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
    expect(metadata.title).toBe("Shipping policy | Gatistwam");
  });
});
