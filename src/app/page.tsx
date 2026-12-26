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
import { story, trustItems, whyItems } from "@/config/home";
import { buildCollectionBanners, catalog, resolveHeroSlides } from "@/lib/catalog";
import { getHeroSlides, getSiteSettings } from "@/lib/content/storefront-content";
import { buildOrganizationJsonLd, buildWebSiteJsonLd, serializeJsonLd } from "@/lib/seo/json-ld";
import { getSiteUrl } from "@/lib/seo/site-url";

export const metadata: Metadata = {
  title: { absolute: "Gatistwam | Handmade eco-friendly bags" },
  description:
    "Shop handmade tote bags, drawstring bags, jute bags, pouches and gift hampers from Gatistwam.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [heroSlides, categories, newProducts, bestSellers, featuredProducts, testimonials, settings] =
    await Promise.all([
      getHeroSlides(),
      catalog.getCategories(),
      catalog.getNewProducts(8),
      catalog.getBestSellers(8),
      catalog.getFeaturedProducts(8),
      catalog.getTestimonials(3),
      getSiteSettings(),
    ]);

  const resolvedSlides = resolveHeroSlides(heroSlides, categories);
  const banners = buildCollectionBanners(categories, [
    ...featuredProducts,
    ...newProducts,
    ...bestSellers,
  ]);
  const spotlightProducts = bestSellers.length > 0 ? bestSellers : featuredProducts;
  const spotlightTitle = bestSellers.length > 0 ? "Best sellers" : "Featured bags";
  const spotlightId = bestSellers.length > 0 ? "best-sellers" : "featured-bags";

  const siteUrl = getSiteUrl();
  const organizationJsonLd = buildOrganizationJsonLd({ siteUrl, settings });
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

      <HeroSlider slides={resolvedSlides} />

      <TrustStrip items={trustItems} />

      {categories.length > 0 && (
        <Section id="categories">
          <div className="space-y-8">
            <SectionHeader title="Shop by category" />
            <CategoryBubbleRow categories={categories} />
          </div>
        </Section>
      )}

      {newProducts.length > 0 && (
        <Section id="new-arrivals" tone="tint">
          <div className="space-y-8">
            <SectionHeader title="New arrivals" href="/new" />
            <ProductCarousel products={newProducts} label="New arrivals" />
          </div>
        </Section>
      )}

      {banners.length > 0 && (
        <Section id="collections">
          <CollectionBanners banners={banners} />
        </Section>
      )}

      {spotlightProducts.length > 0 && (
        <Section id={spotlightId}>
          <div className="space-y-8">
            <SectionHeader title={spotlightTitle} href="/collections/all" />
            <ProductCarousel products={spotlightProducts} label={spotlightTitle} />
          </div>
        </Section>
      )}

      <Section id="our-story" tone="tint">
        <StorySection story={story} />
      </Section>

      <Section id="why-gatistwam">
        <WhyChooseUs items={whyItems} />
      </Section>

      {testimonials.length > 0 && (
        <Section id="reviews">
          <Testimonials testimonials={testimonials} />
        </Section>
      )}
    </>
  );
}
