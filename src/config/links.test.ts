import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { collectionBanners, heroSlides, story } from "@/config/home";
import { policySlugs } from "@/config/policies";
import { footerGroups, navItems } from "@/config/site";
import { categories } from "@/lib/catalog/data/categories";
import { products } from "@/lib/catalog/data/products";

const appDir = path.resolve(import.meta.dirname, "../app");
const categorySlugSet = new Set(["all", ...categories.map((c) => c.slug)]);
const productSlugSet = new Set(products.map((p) => p.slug));
const policySlugSet = new Set<string>(policySlugs);

function resolveInternalHref(href: string): boolean {
  const cleanPath = href.split(/[?#]/)[0];

  if (cleanPath === "/") {
    return fs.existsSync(path.join(appDir, "page.tsx"));
  }

  const trimmed = cleanPath.replace(/^\/+/, "");
  const staticPagePath = path.join(appDir, trimmed, "page.tsx");
  if (fs.existsSync(staticPagePath)) {
    return true;
  }

  const collectionMatch = cleanPath.match(/^\/collections\/([^/]+)$/);
  if (collectionMatch) {
    return categorySlugSet.has(collectionMatch[1]);
  }

  const productMatch = cleanPath.match(/^\/products\/([^/]+)$/);
  if (productMatch) {
    return productSlugSet.has(productMatch[1]);
  }

  const policyMatch = cleanPath.match(/^\/policies\/([^/]+)$/);
  if (policyMatch) {
    return policySlugSet.has(policyMatch[1]);
  }

  return false;
}

describe("internal link guard", () => {
  it("resolves every configured internal link to a real route or valid slug", () => {
    const collected = new Set<string>([
      "/cart",
      "/wishlist",
      "/search",
      "/account",
      story.ctaHref,
    ]);

    for (const item of navItems) {
      collected.add(item.href);
      for (const child of item.children ?? []) {
        collected.add(child.href);
      }
    }
    for (const group of footerGroups) {
      for (const link of group.links) {
        collected.add(link.href);
      }
    }
    for (const slide of heroSlides) {
      collected.add(slide.ctaHref);
    }
    for (const banner of collectionBanners) {
      collected.add(banner.href);
    }

    const internalHrefs = Array.from(collected).filter((href) => href.startsWith("/"));
    const broken = internalHrefs.filter((href) => !resolveInternalHref(href));

    expect(broken, `Unresolved internal links:\n${broken.join("\n")}`).toEqual([]);
  });
});
