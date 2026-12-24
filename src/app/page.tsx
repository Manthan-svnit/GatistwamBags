import type { Metadata } from "next";
import { Section } from "@/components/layout/section";
import { CollectionBanners } from "@/components/sections/collection-banners";
import { HeroSlider } from "@/components/sections/hero-slider";
import { StorySection } from "@/components/sections/story-section";
import { Testimonials } from "@/components/sections/testimonials";
import { TrustStrip } from "@/components/sections/trust-strip";
import { WhyChooseUs } from "@/components/sections/why-choose-us";
import { CategoryBubbleRow } from "@/components/shop/category-bubble";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { SectionHeader } from "@/components/shop/section-header";
import { collectionBanners, heroSlides, story, trustItems, whyItems } from "@/config/home";
import { catalog } from "@/lib/catalog";
import { buildOrganizationJsonLd, buildWebSiteJsonLd, serializeJsonLd } from "@/lib/seo/json-ld";
import { getSiteUrl } from "@/lib/seo/site-url";

export const metadata: Metadata = {
  title: { absolute: "Gatistwam | Handmade eco-friendly bags" },
  description:
    "Shop handmade tote bags, drawstring bags, jute bags, pouches and gift hampers from Gatistwam.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [categories, newProducts, bestSellers, testimonials] = await Promise.all([
    catalog.getCategories(),
    catalog.getNewProducts(8),
    catalog.getBestSellers(8),
    catalog.getTestimonials(3),
  ]);

  const siteUrl = getSiteUrl();
  const organizationJsonLd = buildOrganizationJsonLd({ siteUrl });
  const webSiteJsonLd = buildWebSiteJsonLd({ siteUrl });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(webSiteJsonLd) }}
      />
      <h1 className="sr-only">Gatistwam: handmade eco-friendly bags</h1>

      <HeroSlider slides={heroSlides} />

      <TrustStrip items={trustItems} />

      <Section id="categories">
        <div className="space-y-8">
          <SectionHeader title="Shop by category" />
          <CategoryBubbleRow categories={categories} />
        </div>
      </Section>

      <Section id="new-arrivals" tone="tint">
        <div className="space-y-8">
          <SectionHeader title="New arrivals" href="/new" />
          <ProductCarousel products={newProducts} label="New arrivals" />
        </div>
      </Section>

      <Section id="collections">
        <CollectionBanners banners={collectionBanners} />
      </Section>

      <Section id="best-sellers">
        <div className="space-y-8">
          <SectionHeader title="Best sellers" href="/collections/tote-bags" />
          <ProductCarousel products={bestSellers} label="Best sellers" />
        </div>
      </Section>

      <Section id="our-story" tone="tint">
        <StorySection story={story} />
      </Section>

      <Section id="why-gatistwam">
        <WhyChooseUs items={whyItems} />
      </Section>

      <Section id="reviews">
        <Testimonials testimonials={testimonials} />
      </Section>
    </>
  );
}
