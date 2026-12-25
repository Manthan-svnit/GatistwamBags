import { describe, expect, it } from "vitest";
import { signCloudinaryUpload } from "./cloudinary";
import {
  announcementFormSchema,
  heroSlideFormSchema,
  reviewFormSchema,
  siteSettingsFormSchema,
} from "./content";

describe("admin content validation", () => {
  it("accepts internal hero slide links and rejects external links", () => {
    const valid = heroSlideFormSchema.safeParse({
      eyebrow: "Gatistwam",
      headlineLine1: "Handmade bags",
      headlineLine2: "Built to last",
      text: "Daily cotton totes.",
      ctaLabel: "Shop now",
      ctaHref: "/collections/all",
      desktopImageUrl: "https://res.cloudinary.com/ept7egv6/image/upload/v1/gatistwam/hero/d.jpg",
      mobileImageUrl: "",
      imageAlt: "Banner",
      focus: "right center",
      sortOrder: 0,
      isActive: true,
    });
    expect(valid.success).toBe(true);

    const external = heroSlideFormSchema.safeParse({
      eyebrow: "Gatistwam",
      headlineLine1: "Handmade bags",
      headlineLine2: "",
      text: "",
      ctaLabel: "Shop now",
      ctaHref: "https://evil.com",
      desktopImageUrl: "",
      mobileImageUrl: "",
      imageAlt: "",
      focus: "center",
      sortOrder: 0,
      isActive: true,
    });
    expect(external.success).toBe(false);
  });

  it("validates announcements, site settings, and reviews", () => {
    expect(
      announcementFormSchema.safeParse({ message: "Free shipping", sortOrder: 0, isActive: true })
        .success,
    ).toBe(true);
    expect(
      announcementFormSchema.safeParse({ message: "   ", sortOrder: 0, isActive: true }).success,
    ).toBe(false);

    expect(
      siteSettingsFormSchema.safeParse({
        tagline: "Handmade",
        business_name: "Gatistwam",
        gstin: "",
        email: "not-an-email",
        phone: "",
        address: "",
        support_hours: "",
        whatsapp_message: "",
        social_instagram: "",
        social_facebook: "",
        social_pinterest: "",
      }).success,
    ).toBe(false);

    expect(
      reviewFormSchema.safeParse({
        productId: "11111111-1111-4111-8111-111111111111",
        author: "Aditi R",
        rating: 6,
        title: "",
        body: "",
        verified: true,
        status: "approved",
      }).success,
    ).toBe(false);
  });

  it("allows Cloudinary signed upload to gatistwam/hero", async () => {
    const signed = await signCloudinaryUpload({
      folder: "gatistwam/hero",
      cloudName: "demo-cloud",
      apiKey: "demo-key",
      apiSecret: "secret",
      timestamp: 1700000000,
    });
    expect(signed.folder).toBe("gatistwam/hero");
  });
});
