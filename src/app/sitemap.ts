import type { MetadataRoute } from "next";
import { policySlugs } from "@/config/policies";
import { catalog } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/seo/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [categorySlugs, productSlugs] = await Promise.all([
    catalog.getAllCategorySlugs(),
    catalog.getAllProductSlugs(),
  ]);
  const productEntries = await Promise.all(productSlugs.map((slug) => catalog.getProductBySlug(slug)));

  const staticPaths = [
    "/",
    "/collections/all",
    "/new",
    "/about",
    "/contact",
    "/faq",
    "/reviews",
    ...policySlugs.map((slug) => `/policies/${slug}`),
  ];

  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  const addEntry = (path: string, lastModified?: Date) => {
    const url = `${siteUrl}${path}`;
    if (seen.has(url)) return;
    seen.add(url);
    entries.push(lastModified ? { url, lastModified } : { url });
  };

  for (const path of staticPaths) {
    addEntry(path);
  }

  for (const slug of categorySlugs) {
    addEntry(`/collections/${slug}`);
  }

  for (const product of productEntries) {
    if (!product) continue;
    addEntry(`/products/${product.slug}`, new Date(product.createdAt));
  }

  return entries;
}
