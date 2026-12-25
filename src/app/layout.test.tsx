import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { metadata as newMetadata } from "./new/page";
import { metadata as searchMetadata } from "./search/page";

vi.mock("next/font/google", () => ({
  Poppins: () => ({ variable: "font-poppins" }),
  Jost: () => ({ variable: "font-jost" }),
}));

vi.mock("@/components/layout/announcement-bar", () => ({
  AnnouncementBar: () => null,
}));
vi.mock("@/components/layout/site-header", () => ({
  SiteHeader: () => null,
}));
vi.mock("@/components/layout/footer", () => ({
  Footer: () => null,
}));
vi.mock("@/components/layout/floating-buttons", () => ({
  FloatingButtons: () => null,
}));
vi.mock("@/components/cart/cart-drawer", () => ({
  CartDrawer: () => null,
}));
vi.mock("@/components/layout/storefront-chrome", () => ({
  StorefrontOnly: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/ui/sonner", () => ({
  Toaster: () => null,
}));

describe("layout metadata", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("sets title template with %s and noindex robots for non-indexable sites", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gatistwam.example.workers.dev");
    vi.resetModules();
    const { metadata } = await import("./layout");

    expect(metadata.title).toEqual({
      default: "Gatistwam | Handmade eco-friendly bags",
      template: "%s | Gatistwam",
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("omits robots noindex override for indexable production domains", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gatistwam.in");
    vi.resetModules();
    const { metadata } = await import("./layout");

    expect(metadata.title).toEqual({
      default: "Gatistwam | Handmade eco-friendly bags",
      template: "%s | Gatistwam",
    });
    expect(metadata.robots).toBeUndefined();
    expect(metadata.metadataBase?.toString()).toBe("https://gatistwam.in/");
  });

  it("configures /new canonical and /search noindex metadata", () => {
    expect(newMetadata.alternates?.canonical).toBe("/new");
    expect(searchMetadata.robots).toMatchObject({ index: false });
  });

  it("renders html lang=en, skip link as first focusable element to #main-content, and main landmark", async () => {
    const { default: RootLayout } = await import("./layout");
    const element = await RootLayout({
      children: <p>Page content</p>,
      params: Promise.resolve({}),
    });

    expect(element.type).toBe("html");
    expect(element.props.lang).toBe("en");

    const bodyElement = element.props.children;
    const { container } = render(bodyElement.props.children);
    const focusables = container.querySelectorAll(
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    expect(focusables.length).toBeGreaterThanOrEqual(1);
    expect(focusables[0].tagName.toLowerCase()).toBe("a");
    expect(focusables[0]).toHaveAttribute("href", "#main-content");
    expect(focusables[0].textContent?.toLowerCase()).toContain("skip");

    const main = container.querySelector("main#main-content");
    expect(main).toBeInTheDocument();
  });

  it("exports dynamic = force-dynamic", async () => {
    const mod = await import("./layout");
    expect(mod.dynamic).toBe("force-dynamic");
  });
});
