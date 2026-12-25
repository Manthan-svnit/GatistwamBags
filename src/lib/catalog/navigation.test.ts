import { describe, expect, it } from "vitest";
import { heroSlides } from "@/config/home";
import { categories as sampleCategories } from "./data/categories";
import { products as sampleProducts } from "./data/products";
import {
  buildCollectionBanners,
  buildFooterGroups,
  buildNavItems,
  resolveHeroSlides,
} from "./navigation";
import type { Category, Product } from "./types";

describe("catalog navigation builders", () => {
  it("builds dynamic header nav, footer groups, and banners from sample data", () => {
    const nav = buildNavItems(sampleCategories);
    expect(nav[0]).toEqual({ label: "New Arrivals", href: "/new" });
    expect(nav[nav.length - 1]).toEqual({ label: "Reviews", href: "/reviews" });
    expect(nav).toHaveLength(6); // New Arrivals + up to 4 categories + Reviews

    const footer = buildFooterGroups(sampleCategories);
    expect(footer[0].title).toBe("Shop");
    expect(footer[0].links.some((link) => link.href === "/collections/all")).toBe(true);
    for (const category of sampleCategories) {
      expect(footer[0].links.some((link) => link.href === `/collections/${category.slug}`)).toBe(
        true,
      );
    }

    const banners = buildCollectionBanners(sampleCategories, sampleProducts);
    expect(banners).toHaveLength(3);
    for (const banner of banners) {
      expect(banner.href.startsWith("/collections/")).toBe(true);
      expect(banner.image.length).toBeGreaterThan(0);
    }
  });

  it("handles small Supabase-like data (3 categories, missing category images, 0 products)", () => {
    const smallCategories: Category[] = [
      { id: "c1", slug: "velvet-bags", name: "Velvet Bags", description: "Soft velvet", image: "", sortOrder: 1 },
      { id: "c2", slug: "shopping-carry-bags", name: "Shopping Carry Bags", description: "", image: "", sortOrder: 2 },
      { id: "c3", slug: "drawstring-bags", name: "Drawstring Bags", description: "Storage bags", image: "", sortOrder: 3 },
    ];
    const smallProducts: Product[] = [
      {
        id: "p1",
        slug: "royal-x-bag",
        name: "Royal X bag",
        shortDescription: "",
        description: "",
        categorySlug: "velvet-bags",
        images: [{ src: "https://res.cloudinary.com/demo/royal.jpg", alt: "Royal X bag" }],
        variants: [{ id: "v1", sku: "RX-1", label: "Default", options: {}, pricePaise: 20000, stock: 5 }],
        badges: [],
        material: "Velvet",
        dimensions: "",
        care: "",
        rating: { average: 0, count: 0 },
        isNew: true,
        isFeatured: true,
        isBestSeller: false,
        createdAt: "2026-12-20",
      },
    ];

    const nav = buildNavItems(smallCategories);
    expect(nav.map((item) => item.href)).toEqual([
      "/new",
      "/collections/velvet-bags",
      "/collections/shopping-carry-bags",
      "/collections/drawstring-bags",
      "/reviews",
    ]);

    const footer = buildFooterGroups(smallCategories);
    expect(footer[0].links.map((l) => l.href)).toEqual([
      "/collections/all",
      "/new",
      "/collections/velvet-bags",
      "/collections/shopping-carry-bags",
      "/collections/drawstring-bags",
    ]);

    // Only velvet-bags has a fallback product image; the other two are skipped cleanly
    const banners = buildCollectionBanners(smallCategories, smallProducts);
    expect(banners).toEqual([
      {
        title: "Velvet Bags",
        text: "Soft velvet",
        href: "/collections/velvet-bags",
        image: "https://res.cloudinary.com/demo/royal.jpg",
      },
    ]);

    expect(buildNavItems([])).toEqual([
      { label: "New Arrivals", href: "/new" },
      { label: "Reviews", href: "/reviews" },
    ]);
    expect(buildCollectionBanners([], [])).toEqual([]);
  });

  it("rewrites hero slide category links to /collections/all when categories are missing", () => {
    const sampleResolved = resolveHeroSlides(heroSlides, sampleCategories);
    expect(sampleResolved[0].ctaHref).toBe("/collections/tote-bags");
    expect(sampleResolved[1].ctaHref).toBe("/new");
    expect(sampleResolved[2].ctaHref).toBe("/collections/hampers");

    const supabaseCategories: Category[] = [
      { id: "c1", slug: "velvet-bags", name: "Velvet Bags", description: "", image: "", sortOrder: 1 },
    ];
    const supabaseResolved = resolveHeroSlides(heroSlides, supabaseCategories);
    expect(supabaseResolved[0].ctaHref).toBe("/collections/all");
    expect(supabaseResolved[1].ctaHref).toBe("/new");
    expect(supabaseResolved[2].ctaHref).toBe("/collections/all");
  });
});
