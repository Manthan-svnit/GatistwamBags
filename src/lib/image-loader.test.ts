import { describe, expect, it } from "vitest";
import imageLoader from "./image-loader";

describe("cloudinaryImageLoader", () => {
  it("inserts f_auto,q_auto,c_limit,w_{width} into versioned Cloudinary delivery URLs", () => {
    const src =
      "https://res.cloudinary.com/gatistwam/image/upload/v1735000000/gatistwam/products/royal-x-bag-1.jpg";

    expect(imageLoader({ src, width: 800 })).toBe(
      "https://res.cloudinary.com/gatistwam/image/upload/f_auto,q_auto,c_limit,w_800/v1735000000/gatistwam/products/royal-x-bag-1.jpg",
    );
  });

  it("inserts transforms into unversioned Cloudinary URLs and uses explicit quality when provided", () => {
    const src =
      "https://res.cloudinary.com/ept7egv6/image/upload/v1798102222/WhatsApp_Image_2026-12-24_at_1.03.18_PM_3.jpg";

    expect(imageLoader({ src, width: 640, quality: 80 })).toBe(
      "https://res.cloudinary.com/ept7egv6/image/upload/f_auto,q_80,c_limit,w_640/v1798102222/WhatsApp_Image_2026-12-24_at_1.03.18_PM_3.jpg",
    );
  });

  it("never stacks loader transforms twice when invoked on its own output", () => {
    const original =
      "https://res.cloudinary.com/ept7egv6/image/upload/v1798102222/WhatsApp_Image_2026-12-24_at_1.03.18_PM_3.jpg";
    const first = imageLoader({ src: original, width: 400 });
    const second = imageLoader({ src: first, width: 1200, quality: 85 });

    expect(second).toBe(
      "https://res.cloudinary.com/ept7egv6/image/upload/f_auto,q_85,c_limit,w_1200/v1798102222/WhatsApp_Image_2026-12-24_at_1.03.18_PM_3.jpg",
    );
    expect(second.match(/f_auto/g)).toHaveLength(1);
  });

  it("leaves pre-existing custom Cloudinary transforms untouched without stacking", () => {
    const src =
      "https://res.cloudinary.com/ept7egv6/image/upload/c_fill,w_500,h_500/v1798102222/WhatsApp_Image_2026-12-24_at_1.03.18_PM_3.jpg";

    expect(imageLoader({ src, width: 1000 })).toBe(src);
  });

  it("preserves query strings and hashes on Cloudinary URLs", () => {
    const src =
      "https://res.cloudinary.com/gatistwam/image/upload/v1/gatistwam/bag.jpg?cache=1#top";

    expect(imageLoader({ src, width: 600 })).toBe(
      "https://res.cloudinary.com/gatistwam/image/upload/f_auto,q_auto,c_limit,w_600/v1/gatistwam/bag.jpg?cache=1#top",
    );
  });

  it("appends w={width} to local assets and placeholder SVGs so Next never warns", () => {
    expect(imageLoader({ src: "/placeholders/hero-banner-temp.jpg", width: 1200 })).toBe(
      "/placeholders/hero-banner-temp.jpg?w=1200",
    );
    expect(imageLoader({ src: "/placeholders/bag-1.svg", width: 640 })).toBe(
      "/placeholders/bag-1.svg?w=640",
    );
    expect(imageLoader({ src: "/placeholders/bag-1.svg?v=2#icon", width: 320 })).toBe(
      "/placeholders/bag-1.svg?v=2&w=320#icon",
    );
  });
});
