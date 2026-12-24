import { afterEach, describe, expect, it, vi } from "vitest";
import { metadata as newMetadata } from "./new/page";
import { metadata as searchMetadata } from "./search/page";

vi.mock("next/font/google", () => ({
  Poppins: () => ({ variable: "font-poppins" }),
  Jost: () => ({ variable: "font-jost" }),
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
});
