import { describe, expect, it } from "vitest";
import { heroSlides as sampleHeroSlides } from "@/config/home";
import { announcements as sampleAnnouncements } from "@/config/site";
import {
  fetchAnnouncements,
  fetchHeroSlides,
  fetchSiteSettings,
  HERO_DESKTOP_PLACEHOLDER,
  isValidInternalPath,
  mapDbHeroSlide,
  mapDbSiteSettings,
  type StorefrontContentClient,
} from "./storefront-content";

function createFakeClient(
  responses: Record<string, { data: unknown[] | null; error: { message: string } | null }>,
): StorefrontContentClient {
  return {
    from(table: string) {
      const res = responses[table] ?? { data: [], error: null };
      const promise = Promise.resolve(res);
      return {
        select: () => ({
          eq: () => promise,
          then: promise.then.bind(promise),
        }),
      } as ReturnType<StorefrontContentClient["from"]>;
    },
  };
}

describe("storefront content loader", () => {
  it("validates internal paths strictly", () => {
    expect(isValidInternalPath("/collections/all")).toBe(true);
    expect(isValidInternalPath("/new?sort=price-asc")).toBe(true);
    expect(isValidInternalPath("https://evil.com")).toBe(false);
    expect(isValidInternalPath("//evil.com")).toBe(false);
    expect(isValidInternalPath("javascript:alert(1)")).toBe(false);
    expect(isValidInternalPath("")).toBe(false);
  });

  it("returns sample content unchanged when CATALOG_SOURCE is unset", async () => {
    expect(await fetchHeroSlides({ env: {} })).toEqual(sampleHeroSlides);
    expect(await fetchAnnouncements({ env: {} })).toEqual(sampleAnnouncements);
    const settings = await fetchSiteSettings({ env: {} });
    expect(settings.tagline).toBe("Handmade eco-friendly bags");
    expect(settings.socialLinks.length).toBeGreaterThan(0);
  });

  it("maps Supabase hero slides safely (empty images -> placeholder, external href -> /collections/all)", () => {
    const mapped = mapDbHeroSlide({
      id: "s-1",
      sort_order: 0,
      eyebrow: null,
      headline_line1: "Fresh bags",
      headline_line2: null,
      text: null,
      cta_label: null,
      cta_href: "https://evil.com/phish",
      desktop_image_url: null,
      mobile_image_url: "",
      image_alt: null,
      focus: null,
      is_active: true,
    });
    expect(mapped.ctaHref).toBe("/collections/all");
    expect(mapped.desktopImage).toBe(HERO_DESKTOP_PLACEHOLDER);
    expect(mapped.mobileImage).toBe(HERO_DESKTOP_PLACEHOLDER);
    expect(mapped.imageAlt).toBe("Fresh bags");
  });

  it("handles empty Supabase tables gracefully and filters inactive rows", async () => {
    const emptyClient = createFakeClient({
      hero_slides: { data: [], error: null },
      announcements: { data: [], error: null },
      site_settings: { data: [], error: null },
    });

    expect(await fetchHeroSlides({ env: { CATALOG_SOURCE: "supabase" }, client: emptyClient })).toEqual([]);
    expect(
      await fetchAnnouncements({ env: { CATALOG_SOURCE: "supabase" }, client: emptyClient }),
    ).toEqual([]);
    const settings = await fetchSiteSettings({
      env: { CATALOG_SOURCE: "supabase" },
      client: emptyClient,
    });
    expect(settings.socialLinks).toEqual([]);
    expect(settings.tagline).toBe("Handmade eco-friendly bags");
  });

  it("omits invalid or blank social links in mapDbSiteSettings", () => {
    const settings = mapDbSiteSettings([
      { key: "tagline", value: "Custom tagline" },
      { key: "social_instagram", value: "https://instagram.com/gatistwam" },
      { key: "social_facebook", value: "javascript:alert(1)" },
      { key: "social_pinterest", value: "" },
    ]);
    expect(settings.tagline).toBe("Custom tagline");
    expect(settings.socialLinks).toEqual([
      { label: "Instagram", href: "https://instagram.com/gatistwam" },
    ]);
  });

  it("surfaces Supabase query errors instead of falling back to sample data", async () => {
    const errorClient = createFakeClient({
      hero_slides: { data: null, error: { message: "permission denied" } },
    });
    await expect(
      fetchHeroSlides({ env: { CATALOG_SOURCE: "supabase" }, client: errorClient }),
    ).rejects.toThrow(/permission denied/);
  });
});
