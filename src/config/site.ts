export interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export interface FooterGroup {
  title: string;
  links: { label: string; href: string }[];
}

export interface SocialLink {
  label: string;
  href: string;
}

export const siteConfig = {
  name: "Gatistwam",
  tagline: "Handmade eco-friendly bags",
  copyrightYear: 2026,
  businessName: "TODO(client): registered business name",
  gstin: "TODO(client): GSTIN",
  address: "TODO(client): address",
  email: "TODO(client): email",
  phone: "TODO(client): phone number",
  supportHours: "TODO(client): days and hours",
  grievanceOfficer: {
    name: "TODO(client): name",
    email: "TODO(client): email",
    phone: "TODO(client): phone",
    hours: "TODO(client): hours",
  },
  policiesLastUpdated: "TODO(client): date",
  whatsappMessage: "Hi Gatistwam! I have a question about a product.",
} as const;

export const announcements: string[] = [
  "Handmade in India",
  // TODO(client): confirm free shipping threshold
  "Free shipping on orders above ₹999",
  "Eco-friendly bags, made with care",
];

export const navItems: NavItem[] = [
  { label: "New Arrivals", href: "/new" },
  { label: "Tote Bags", href: "/collections/tote-bags" },
  { label: "Drawstring Bags", href: "/collections/drawstring-bags" },
  {
    label: "Jute Bags",
    href: "/collections/jute-bags",
    // TODO(client): confirm Jute Bags subcategories
    children: [
      { label: "Market Jute Totes", href: "/collections/jute-bags?q=market" },
      { label: "Lunch & Bottle Bags", href: "/collections/jute-bags?q=lunch" },
    ],
  },
  { label: "Gift Hampers", href: "/collections/hampers" },
  { label: "Reviews", href: "/reviews" },
];

export const footerGroups: FooterGroup[] = [
  {
    title: "Information",
    links: [
      { label: "Our story", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    title: "Our policies",
    links: [
      { label: "Shipping", href: "/policies/shipping" },
      { label: "Returns and refunds", href: "/policies/returns" },
      { label: "Privacy", href: "/policies/privacy" },
      { label: "Terms", href: "/policies/terms" },
    ],
  },
];

// TODO(client): replace placeholder social profile URLs
export const socialLinks: SocialLink[] = [
  { label: "Instagram", href: "https://instagram.com/TODO" },
  { label: "Facebook", href: "https://facebook.com/TODO" },
  { label: "Pinterest", href: "https://pinterest.com/TODO" },
];
