import type { MetadataRoute } from "next";
import { getSiteUrl, isIndexableSite } from "@/lib/seo/site-url";

export default function robots(): MetadataRoute.Robots {
  if (!isIndexableSite()) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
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
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
