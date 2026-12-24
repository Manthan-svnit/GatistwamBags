export interface OgImageConfig {
  url: string;
  width: number;
  height: number;
  alt: string;
}

export const seoConfig = {
  defaultTitle: "Gatistwam | Handmade eco-friendly bags",
  titleTemplate: "%s | Gatistwam",
  defaultDescription:
    "Shop handmade tote bags, drawstring bags, jute bags, pouches and gift hampers from Gatistwam.",
  locale: "en_IN",
  // TODO(client): supply a 1200x630 JPG or PNG in /public and set it here
  defaultOgImage: null as OgImageConfig | null,
};
