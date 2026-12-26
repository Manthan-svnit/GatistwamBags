// TODO(client): replace all placeholder copy and imagery with final brand content.

export type HomeIconKey =
  | "hand"
  | "leaf"
  | "shieldCheck"
  | "truck"
  | "repeat"
  | "feather"
  | "scissors";

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: {
    line1: string;
    line2: string;
  };
  text: string;
  ctaLabel: string;
  ctaHref: string;
  desktopImage: string;
  mobileImage: string;
  imageAlt: string;
  // TODO(client): set the focal point per photo
  focus?: string;
}

export interface FeatureItem {
  icon: HomeIconKey;
  title: string;
  text: string;
}

export interface CollectionBannerItem {
  title: string;
  text: string;
  href: string;
  image: string;
}

export interface StoryContent {
  eyebrow: string;
  title: string;
  paragraphs: string[];
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
}

export const heroSlides: HeroSlide[] = [
  {
    id: "slide-1",
    eyebrow: "Gatistwam",
    headline: {
      line1: "Handmade in India",
      line2: "Bags made to last",
    },
    text: "Thoughtfully stitched cotton, canvas, and jute bags built for everyday carry.",
    ctaLabel: "Shop all bags",
    ctaHref: "/collections/tote-bags",
    // Temporary preview image — replace with final asset or revert to hero-placeholder.svg.
    desktopImage: "/placeholders/hero-banner-temp.jpg",
    mobileImage: "/placeholders/hero-mobile-placeholder.svg",
    imageAlt: "Illustration of Gatistwam handmade cotton and canvas bags",
    // TODO(client): set the focal point per photo
    focus: "right center",
  },
  {
    id: "slide-2",
    eyebrow: "Latest collection",
    headline: {
      line1: "New arrivals",
      line2: "Fresh from our workshop",
    },
    text: "Explore newly cut totes, everyday pouches, and drawstring sets in small batches.",
    ctaLabel: "Explore new arrivals",
    ctaHref: "/new",
    desktopImage: "/placeholders/hero-placeholder.svg",
    mobileImage: "/placeholders/hero-mobile-placeholder.svg",
    imageAlt: "Illustration of newly arrived handmade fabric bags",
    // TODO(client): set the focal point per photo
    focus: "right center",
  },
  {
    id: "slide-3",
    eyebrow: "Festive & personal",
    headline: {
      line1: "Gifting",
      line2: "Hampers worth sharing",
    },
    text: "Coordinated tote, pouch, and potli sets paired neatly for thoughtful gifting.",
    ctaLabel: "Shop gift hampers",
    ctaHref: "/collections/hampers",
    desktopImage: "/placeholders/hero-placeholder.svg",
    mobileImage: "/placeholders/hero-mobile-placeholder.svg",
    imageAlt: "Illustration of Gatistwam gift hamper bag and pouch sets",
    // TODO(client): set the focal point per photo
    focus: "right center",
  },
];

// TODO(client): confirm promises before launch
export const trustItems: FeatureItem[] = [
  {
    icon: "hand",
    title: "Handmade",
    text: "Made by hand in small batches.",
  },
  {
    icon: "leaf",
    title: "Natural materials",
    text: "Cotton, jute, and sturdy canvas.",
  },
  {
    icon: "shieldCheck",
    title: "Easy ordering",
    text: "We confirm your order and arrange payment directly.",
  },
  {
    icon: "truck",
    title: "Delivery across India",
    text: "Dispatched safely to your doorstep.",
  },
];

// TODO(client): confirm final brand copy
export const whyItems: FeatureItem[] = [
  {
    icon: "leaf",
    title: "Natural materials",
    text: "Cut from woven cotton, durable canvas, and natural jute fabrics.",
  },
  {
    icon: "repeat",
    title: "Made to be reused",
    text: "Reinforced seams and sturdy handles designed for repeat daily trips.",
  },
  {
    icon: "feather",
    title: "Light to carry",
    text: "Easy to fold into a purse or backpack when you are not using it.",
  },
  {
    icon: "scissors",
    title: "Stitched by hand",
    text: "Assembled in small batches with careful attention to every seam.",
  },
];

// TODO(client): confirm featured banner collections
export const collectionBanners: CollectionBannerItem[] = [
  {
    title: "Kids Bags",
    text: "Lightweight bags sized for school days, storybooks, and outings.",
    href: "/collections/kids-bags",
    image: "/placeholders/category-5.svg",
  },
  {
    title: "Gift Hampers",
    text: "Paired tote, pouch, and potli sets ready for personal gifting.",
    href: "/collections/hampers",
    image: "/placeholders/category-6.svg",
  },
  {
    title: "Jute Bags",
    text: "Structured natural jute carriers built for markets and lunches.",
    href: "/collections/jute-bags",
    image: "/placeholders/category-3.svg",
  },
];

export const story: StoryContent = {
  eyebrow: "Our craft",
  title: "Made by hand, with care",
  // TODO(client): replace with the real brand story
  paragraphs: [
    "TODO(client): Gatistwam began with a simple goal — sewing sturdy, everyday bags from cotton, canvas, and jute that people enjoy carrying again and again.",
    "TODO(client): Every batch is cut and stitched in modest runs, keeping seams tidy, handles comfortable, and colours easy to pair with daily wardrobes.",
  ],
  ctaLabel: "Read our story",
  ctaHref: "/about",
  image: "/placeholders/story-placeholder.svg",
  imageAlt: "Illustration representing handmade stitched fabric bags from the Gatistwam workshop",
};
