import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { AnnouncementsManager } from "@/components/admin/announcements-manager";
import { HeroSlidesManager } from "@/components/admin/hero-slides-manager";
import { ReviewsManager } from "@/components/admin/reviews-manager";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { expectBasicA11y } from "@/test/a11y";
import { metadata as announcementsMeta } from "./announcements/page";
import { metadata as heroMeta } from "./hero/page";
import { metadata as settingsMeta } from "./settings/page";
import { metadata as reviewsMeta } from "../reviews/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/admin/content-actions", () => ({
  saveHeroSlideAction: vi.fn(async () => ({ ok: true, message: "Saved" })),
  toggleHeroSlideAction: vi.fn(async () => ({ ok: true, message: "Updated" })),
  reorderHeroSlideAction: vi.fn(async () => ({ ok: true, message: "Reordered" })),
  deleteHeroSlideAction: vi.fn(async () => ({ ok: true, message: "Deleted" })),
  saveAnnouncementAction: vi.fn(async () => ({ ok: true, message: "Saved" })),
  toggleAnnouncementAction: vi.fn(async () => ({ ok: true, message: "Updated" })),
  reorderAnnouncementAction: vi.fn(async () => ({ ok: true, message: "Reordered" })),
  deleteAnnouncementAction: vi.fn(async () => ({ ok: true, message: "Deleted" })),
  saveSiteSettingsAction: vi.fn(async () => ({ ok: true, message: "Saved" })),
  createReviewAction: vi.fn(async () => ({ ok: true, message: "Added" })),
  updateReviewStatusAction: vi.fn(async () => ({ ok: true, message: "Updated" })),
  deleteReviewAction: vi.fn(async () => ({ ok: true, message: "Deleted" })),
}));

vi.mock("@/lib/admin/upload-client", () => ({
  uploadImageDirectToCloudinary: vi.fn(),
}));

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("admin content management pages", () => {
  it("sets noindex metadata on all content & review admin pages", () => {
    expect(heroMeta.robots).toEqual({ index: false, follow: false });
    expect(announcementsMeta.robots).toEqual({ index: false, follow: false });
    expect(settingsMeta.robots).toEqual({ index: false, follow: false });
    expect(reviewsMeta.robots).toEqual({ index: false, follow: false });
  });

  it("renders hero slides, announcements, site settings, and reviews managers accessibly", () => {
    const hero = render(
      <HeroSlidesManager
        slides={[
          {
            id: "s-1",
            eyebrow: "Gatistwam",
            headlineLine1: "Handmade bags",
            headlineLine2: "Made to last",
            text: "Daily bags",
            ctaLabel: "Shop",
            ctaHref: "/collections/all",
            desktopImageUrl: null,
            mobileImageUrl: null,
            imageAlt: "Banner",
            focus: "right center",
            sortOrder: 0,
            isActive: true,
          },
        ]}
      />,
    );
    expect(screen.getByText("Handmade bags")).toBeInTheDocument();
    expectBasicA11y(hero.container);
    hero.unmount();

    const ann = render(
      <AnnouncementsManager
        announcements={[{ id: "a-1", message: "Free shipping above ₹999", sortOrder: 0, isActive: true }]}
      />,
    );
    expect(screen.getByText("Free shipping above ₹999")).toBeInTheDocument();
    expectBasicA11y(ann.container);
    ann.unmount();

    const settings = render(
      <SiteSettingsForm
        initialValues={{
          tagline: "Handmade eco-friendly bags",
          business_name: "Gatistwam",
          gstin: "",
          email: "hello@gatistwam.in",
          phone: "",
          address: "",
          support_hours: "",
          whatsapp_message: "",
          social_instagram: "",
          social_facebook: "",
          social_pinterest: "",
          shipping_fee_rupees: "",
        }}
      />,
    );
    expect(screen.getByLabelText("Support email")).toHaveValue("hello@gatistwam.in");
    expectBasicA11y(settings.container);
    settings.unmount();

    const reviews = render(
      <ReviewsManager
        products={[{ id: "p-1", name: "Royal X bag", slug: "royal-x-bag" }]}
        reviews={[
          {
            id: "r-1",
            productId: "p-1",
            productName: "Royal X bag",
            author: "Aditi R",
            rating: 5,
            title: "Great bag",
            body: "Sturdy and pretty.",
            verified: true,
            status: "pending",
            createdAt: "2026-12-20T00:00:00.000Z",
          },
        ]}
      />,
    );
    expect(screen.getByText("Aditi R")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pending (1)" }));
    expect(screen.getByText("Great bag")).toBeInTheDocument();
    expectBasicA11y(reviews.container);
  });
});
