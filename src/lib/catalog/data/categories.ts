// SAMPLE DATA ONLY. TODO(client): replace with the real catalogue.
import type { Category } from "../types";

export const categories: Category[] = [
  {
    id: "cat-tote-bags",
    slug: "tote-bags",
    name: "Tote Bags",
    description: "Roomy cotton and canvas totes stitched for everyday errands and commutes.",
    image: "/placeholders/category-1.svg",
    sortOrder: 1,
  },
  {
    id: "cat-drawstring-bags",
    slug: "drawstring-bags",
    name: "Drawstring Bags",
    description: "Soft potlis and drawstring sacks for gifting, travel, and neat storage.",
    image: "/placeholders/category-2.svg",
    sortOrder: 2,
  },
  {
    id: "cat-jute-bags",
    slug: "jute-bags",
    name: "Jute Bags",
    description: "Structured jute carriers for markets, lunches, and daily shopping trips.",
    image: "/placeholders/category-3.svg",
    sortOrder: 3,
  },
  {
    id: "cat-pouches",
    slug: "pouches",
    name: "Pouches",
    description: "Compact zipped pouches for stationery, toiletries, cables, and essentials.",
    image: "/placeholders/category-4.svg",
    sortOrder: 4,
  },
  {
    id: "cat-kids-bags",
    slug: "kids-bags",
    name: "Kids Bags",
    description: "Lightweight cotton and canvas bags sized for little hands and school days.",
    image: "/placeholders/category-5.svg",
    sortOrder: 5,
  },
  {
    id: "cat-hampers",
    slug: "hampers",
    name: "Gift Hampers",
    description: "Paired bag and pouch sets wrapped neatly for festive and personal gifting.",
    image: "/placeholders/category-6.svg",
    sortOrder: 6,
  },
];
