import { describe, expect, it } from "vitest";
import { products } from "@/lib/catalog/data/products";
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildProductJsonLd,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from "./json-ld";

const SITE_URL = "https://gatistwam.example";

describe("json-ld helpers", () => {
  it("escapes < characters in serializeJsonLd", () => {
    const serialized = serializeJsonLd({ name: "</script><img src=x>" });
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
  });

  it("builds AggregateOffer when variants have multiple prices and includes aggregateRating", () => {
    const ranged = products.find((p) => p.id === "prod-01")!;
    const jsonLd = buildProductJsonLd({ product: ranged, siteUrl: SITE_URL });

    expect(jsonLd["@type"]).toBe("Product");
    expect(jsonLd.image).toEqual(ranged.images.map((img) => `${SITE_URL}${img.src}`));
    expect(jsonLd.offers).toMatchObject({
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: "699.00",
      highPrice: "899.00",
      offerCount: ranged.variants.length,
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/products/${ranged.slug}`,
    });
    expect(jsonLd.aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: ranged.rating.average,
      reviewCount: ranged.rating.count,
    });
  });

  it("builds single Offer, OutOfStock availability, and omits aggregateRating when no reviews", () => {
    const soldOut = products.find((p) => p.id === "prod-09")!;
    const jsonLd = buildProductJsonLd({ product: soldOut, siteUrl: SITE_URL });

    expect(jsonLd.offers).toMatchObject({
      "@type": "Offer",
      priceCurrency: "INR",
      price: "399.00",
      availability: "https://schema.org/OutOfStock",
    });
    expect(jsonLd.aggregateRating).toBeUndefined();
  });

  it("builds BreadcrumbList with 1-based positions and absolute urls", () => {
    const jsonLd = buildBreadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Tote Bags", path: "/collections/tote-bags" },
        { name: "Everyday Canvas Tote", path: "/products/everyday-canvas-tote" },
      ],
      SITE_URL,
    );

    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "Tote Bags",
          item: `${SITE_URL}/collections/tote-bags`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Everyday Canvas Tote",
          item: `${SITE_URL}/products/everyday-canvas-tote`,
        },
      ],
    });
  });

  it("builds Organization JSON-LD omitting placeholder fields and TODO values", () => {
    const jsonLd = buildOrganizationJsonLd({ siteUrl: SITE_URL });
    const serialized = serializeJsonLd(jsonLd);

    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Gatistwam",
      url: `${SITE_URL}/`,
    });
    expect(jsonLd.email).toBeUndefined();
    expect(jsonLd.telephone).toBeUndefined();
    expect(jsonLd.sameAs).toBeUndefined();
    expect(serialized).not.toContain("TODO(client)");
    expect(serialized).not.toContain("TODO");
    expect(() => JSON.parse(serialized)).not.toThrow();
  });

  it("builds WebSite JSON-LD without SearchAction", () => {
    const jsonLd = buildWebSiteJsonLd({ siteUrl: SITE_URL });
    const serialized = serializeJsonLd(jsonLd);

    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Gatistwam",
      url: `${SITE_URL}/`,
    });
    expect(jsonLd.potentialAction).toBeUndefined();
    expect(serialized).not.toContain("TODO(client)");
    expect(() => JSON.parse(serialized)).not.toThrow();
  });

  it("keeps full Cloudinary URLs untouched in Product JSON-LD and uses admin settings for Organization JSON-LD", () => {
    const baseProduct = products.find((p) => p.id === "prod-01")!;
    const cloudUrl = "https://res.cloudinary.com/ept7egv6/image/upload/v1/bag.jpg";
    const productJsonLd = buildProductJsonLd({
      product: {
        ...baseProduct,
        images: [
          { src: cloudUrl, alt: "Bag" },
          { src: "/placeholders/bag-1.svg", alt: "Local" },
        ],
      },
      siteUrl: SITE_URL,
    });
    expect(productJsonLd.image).toEqual([cloudUrl, `${SITE_URL}/placeholders/bag-1.svg`]);

    const orgJsonLd = buildOrganizationJsonLd({
      siteUrl: SITE_URL,
      settings: {
        email: "care@gatistwam.in",
        phone: "+91 98765 43210",
        socialLinks: [{ label: "Instagram", href: "https://instagram.com/gatistwam" }],
      },
    });
    expect(orgJsonLd).toMatchObject({
      email: "care@gatistwam.in",
      telephone: "+91 98765 43210",
      sameAs: ["https://instagram.com/gatistwam"],
    });
  });
});
