import { siteConfig, socialLinks, type SocialLink } from "@/config/site";
import { getPriceRange, isProductInStock, type Product } from "@/lib/catalog";
import { isPlaceholder } from "@/lib/placeholders";

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function toAbsoluteUrl(siteUrl: string, path: string): string {
  const trimmed = path.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const base = siteUrl.replace(/\/+$/, "");
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${base}${normalizedPath}`;
}

function formatPriceString(paise: number): string {
  return (paise / 100).toFixed(2);
}

export function buildProductJsonLd({
  product,
  siteUrl,
}: {
  product: Product;
  siteUrl: string;
}): Record<string, unknown> {
  const url = toAbsoluteUrl(siteUrl, `/products/${product.slug}`);
  const availability = isProductInStock(product)
    ? "https://schema.org/InStock"
    : "https://schema.org/OutOfStock";
  const range = getPriceRange(product);

  const offers = range.hasRange
    ? {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        lowPrice: formatPriceString(range.minPaise),
        highPrice: formatPriceString(range.maxPaise),
        offerCount: product.variants.length,
        availability,
        url,
      }
    : {
        "@type": "Offer",
        priceCurrency: "INR",
        price: formatPriceString(range.minPaise),
        availability,
        url,
      };

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.variants[0]?.sku,
    brand: {
      "@type": "Brand",
      name: "Gatistwam",
    },
    image: product.images.map((image) => toAbsoluteUrl(siteUrl, image.src)),
    category: product.categorySlug,
    material: product.material,
    offers,
  };

  if (product.rating.count > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.rating.average,
      reviewCount: product.rating.count,
    };
  }

  return schema;
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  siteUrl: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: toAbsoluteUrl(siteUrl, item.path),
    })),
  };
}

function isPlaceholderSocialUrl(url: string): boolean {
  return isPlaceholder(url) || /\/TODO\b/i.test(url);
}

export interface OrganizationSettings {
  email?: string;
  phone?: string;
  socialLinks?: SocialLink[];
}

export function buildOrganizationJsonLd({
  siteUrl,
  settings,
}: {
  siteUrl: string;
  settings?: OrganizationSettings;
}): Record<string, unknown> {
  const email = settings?.email ?? siteConfig.email;
  const phone = settings?.phone ?? siteConfig.phone;
  const links = settings?.socialLinks ?? socialLinks;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: toAbsoluteUrl(siteUrl, "/"),
  };

  if (email && !isPlaceholder(email)) {
    schema.email = email;
  }

  if (phone && !isPlaceholder(phone)) {
    schema.telephone = phone;
  }

  const sameAs = links
    .map((link) => link.href)
    .filter((href) => href && !isPlaceholderSocialUrl(href));

  if (sameAs.length > 0) {
    schema.sameAs = sameAs;
  }

  return schema;
}

export function buildWebSiteJsonLd({ siteUrl }: { siteUrl: string }): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: toAbsoluteUrl(siteUrl, "/"),
  };
}
