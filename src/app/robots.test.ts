import { afterEach, describe, expect, it, vi } from "vitest";

describe("robots.ts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("disallows everything and omits sitemap for non-indexable sites", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gatistwam.manthan.workers.dev");
    vi.resetModules();
    const { default: robots } = await import("./robots");

    expect(robots()).toEqual({
      rules: [{ userAgent: "*", disallow: "/" }],
    });
  });

  it("allows crawling with private disallows and sitemap for indexable sites", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gatistwam.in/");
    vi.resetModules();
    const { default: robots } = await import("./robots");

    expect(robots()).toEqual({
      rules: [
        {
          userAgent: "*",
          allow: "/",
          disallow: [
            "/cart",
            "/wishlist",
            "/account",
            "/search",
            "/styleguide",
            "/admin",
            "/checkout",
            "/api",
            "/auth",
          ],
        },
      ],
      sitemap: "https://gatistwam.in/sitemap.xml",
    });
  });
});
