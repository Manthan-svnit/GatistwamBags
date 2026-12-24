import { afterEach, describe, expect, it, vi } from "vitest";
import { policySlugs } from "@/config/policies";
import { catalog } from "@/lib/catalog";

describe("sitemap.ts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("includes all public routes with unique absolute URLs and excludes private routes", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gatistwam.in/");
    vi.resetModules();
    const { default: sitemap } = await import("./sitemap");

    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    // Absolute and unique
    for (const url of urls) {
      expect(url.startsWith("https://gatistwam.in/")).toBe(true);
    }
    expect(new Set(urls).size).toBe(urls.length);

    // Static public pages
    expect(urls).toContain("https://gatistwam.in/");
    expect(urls).toContain("https://gatistwam.in/collections/all");
    expect(urls).toContain("https://gatistwam.in/new");
    expect(urls).toContain("https://gatistwam.in/about");
    expect(urls).toContain("https://gatistwam.in/contact");
    expect(urls).toContain("https://gatistwam.in/faq");
    expect(urls).toContain("https://gatistwam.in/reviews");

    // Policies
    for (const slug of policySlugs) {
      expect(urls).toContain(`https://gatistwam.in/policies/${slug}`);
    }

    // Categories
    const categorySlugs = await catalog.getAllCategorySlugs();
    for (const slug of categorySlugs) {
      expect(urls).toContain(`https://gatistwam.in/collections/${slug}`);
    }

    // Products with lastModified dates
    const productSlugs = await catalog.getAllProductSlugs();
    for (const slug of productSlugs) {
      const entry = entries.find((item) => item.url === `https://gatistwam.in/products/${slug}`);
      expect(entry).toBeDefined();
      expect(entry?.lastModified).toBeInstanceOf(Date);
    }

    // Excluded private/utility pages
    for (const excluded of ["/cart", "/wishlist", "/account", "/search", "/styleguide"]) {
      expect(urls).not.toContain(`https://gatistwam.in${excluded}`);
    }
  });
});
