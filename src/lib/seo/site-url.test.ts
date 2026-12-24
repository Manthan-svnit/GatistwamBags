import { afterEach, describe, expect, it, vi } from "vitest";

describe("site-url", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("strips trailing slashes from NEXT_PUBLIC_SITE_URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gatistwam.in///");
    vi.resetModules();
    const { getSiteUrl } = await import("./site-url");

    expect(getSiteUrl()).toBe("https://gatistwam.in");
  });

  it.each([
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://example.com",
    "https://gatistwam.manthan.workers.dev",
  ])("treats %s as non-indexable", async (url) => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", url);
    vi.resetModules();
    const { isIndexableSite } = await import("./site-url");

    expect(isIndexableSite()).toBe(false);
  });

  it("treats production custom domain as indexable", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gatistwam.in");
    vi.resetModules();
    const { isIndexableSite } = await import("./site-url");

    expect(isIndexableSite()).toBe(true);
  });
});
