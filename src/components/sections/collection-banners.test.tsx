import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { collectionBanners } from "@/config/home";
import { CollectionBanners } from "./collection-banners";

describe("CollectionBanners", () => {
  it("renders each banner as a link with the right href", () => {
    render(<CollectionBanners banners={collectionBanners} />);

    for (const banner of collectionBanners) {
      expect(screen.getByRole("link", { name: new RegExp(banner.title) })).toHaveAttribute(
        "href",
        banner.href,
      );
      expect(screen.getByText(banner.text)).toBeInTheDocument();
    }
  });
});
