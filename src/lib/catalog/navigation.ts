import type { CollectionBannerItem, HeroSlide } from "@/config/home";
import { footerGroups as staticFooterGroups, type FooterGroup, type NavItem } from "@/config/site";
import type { Category, Product } from "./types";

const MAX_HEADER_CATEGORIES = 4;
const MAX_COLLECTION_BANNERS = 3;

export function buildNavItems(categories: Category[]): NavItem[] {
  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const categoryItems: NavItem[] = sorted.slice(0, MAX_HEADER_CATEGORIES).map((category) => ({
    label: category.name,
    href: `/collections/${category.slug}`,
  }));

  return [
    { label: "New Arrivals", href: "/new" },
    ...categoryItems,
    { label: "Reviews", href: "/reviews" },
  ];
}

export function buildFooterGroups(categories: Category[]): FooterGroup[] {
  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const shopLinks: FooterGroup["links"] = [
    { label: "All products", href: "/collections/all" },
    { label: "New arrivals", href: "/new" },
    ...sorted.map((category) => ({
      label: category.name,
      href: `/collections/${category.slug}`,
    })),
  ];

  return [{ title: "Shop", links: shopLinks }, ...staticFooterGroups];
}

export function buildCollectionBanners(
  categories: Category[],
  products: Product[],
): CollectionBannerItem[] {
  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const banners: CollectionBannerItem[] = [];

  for (const category of sorted) {
    if (banners.length >= MAX_COLLECTION_BANNERS) break;

    const fallbackImage = products.find(
      (product) => product.categorySlug === category.slug && product.images.length > 0,
    )?.images[0]?.src;
    const image = category.image.trim() || fallbackImage || "";

    if (!image) continue;

    banners.push({
      title: category.name,
      text: category.description.trim() || "Explore our handmade collection.",
      href: `/collections/${category.slug}`,
      image,
    });
  }

  return banners;
}

export function resolveHeroSlides(slides: HeroSlide[], categories: Category[]): HeroSlide[] {
  const validSlugs = new Set(categories.map((category) => category.slug));

  return slides.map((slide) => {
    const match = slide.ctaHref.match(/^\/collections\/([^/?#]+)(.*)$/);
    if (!match) return slide;
    const slug = match[1];
    const rest = match[2] ?? "";
    if (slug === "all" || validSlugs.has(slug)) {
      return slide;
    }
    return {
      ...slide,
      ctaHref: `/collections/all${rest}`,
    };
  });
}
