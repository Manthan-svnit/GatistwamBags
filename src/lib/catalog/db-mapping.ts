import type { BadgeType, Category, Product, ProductImage, ProductVariant, Review } from "./types";

export interface DbCategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  image_public_id: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  category_id: string | null;
  short_description: string | null;
  description: string | null;
  material: string | null;
  dimensions: string | null;
  care: string | null;
  badges: string[] | null;
  is_new: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  status: "draft" | "published" | "archived" | string;
  created_at: string;
  updated_at: string;
}

export interface DbProductImageRow {
  id: string;
  product_id: string;
  public_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
  created_at: string;
}

export interface DbProductVariantRow {
  id: string;
  product_id: string;
  sku: string | null;
  label: string | null;
  color: string | null;
  size: string | null;
  price_paise: number | null;
  mrp_paise: number | null;
  stock: number;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface DbReviewRow {
  id: string;
  product_id: string;
  author: string;
  rating: number;
  title: string | null;
  body: string | null;
  verified: boolean;
  status: "pending" | "approved" | "hidden" | string;
  created_at: string;
}

const VALID_BADGES = new Set<BadgeType>(["new", "handmade", "eco"]);
const KEBAB_CASE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UNCATEGORIZED_SLUG = "uncategorized";
export const CATEGORY_PLACEHOLDER_IMAGE = "/placeholders/category-1.svg";

function toIsoDate(value: string): string {
  const datePart = value.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : "1970-01-01";
}

function normalizeBadges(badges: string[] | null): BadgeType[] {
  if (!Array.isArray(badges)) return [];
  return badges.filter((badge): badge is BadgeType => VALID_BADGES.has(badge as BadgeType));
}

export function mapDbCategory(row: DbCategoryRow): Category | null {
  if (!row.is_active) return null;
  const slug = row.slug?.trim() ?? "";
  const name = row.name?.trim() ?? "";
  if (!slug || !name || !KEBAB_CASE_REGEX.test(slug)) return null;

  return {
    id: row.id,
    slug,
    name,
    description: row.description?.trim() ?? "",
    image: row.image_url?.trim() || CATEGORY_PLACEHOLDER_IMAGE,
    sortOrder: Number.isFinite(row.sort_order) ? Math.max(0, Math.floor(row.sort_order)) : 0,
  };
}

export function mapDbImages(rows: DbProductImageRow[], productName: string): ProductImage[] {
  return [...rows]
    .filter((row) => typeof row.url === "string" && row.url.trim().length > 0)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => ({
      src: row.url.trim(),
      alt: row.alt?.trim() || productName,
    }));
}

export function mapDbVariants(
  rows: DbProductVariantRow[],
  productSlug: string,
): ProductVariant[] {
  const activeWithPrice = [...rows]
    .filter(
      (row) =>
        row.is_active &&
        row.price_paise !== null &&
        Number.isInteger(row.price_paise) &&
        row.price_paise > 0,
    )
    .sort((a, b) => a.sort_order - b.sort_order);

  return activeWithPrice.map((row, index) => {
    const pricePaise = row.price_paise as number;
    const color = row.color?.trim() || undefined;
    const size = row.size?.trim() || undefined;
    const label =
      row.label?.trim() || [color, size].filter(Boolean).join(" / ") || "Default";
    const mrpPaise =
      row.mrp_paise !== null &&
      Number.isInteger(row.mrp_paise) &&
      row.mrp_paise > pricePaise
        ? row.mrp_paise
        : undefined;

    return {
      id: row.id,
      sku: row.sku?.trim() || `${productSlug}-v${index + 1}`,
      label,
      options: {
        ...(color ? { color } : {}),
        ...(size ? { size } : {}),
      },
      pricePaise,
      ...(mrpPaise !== undefined ? { mrpPaise } : {}),
      stock: Number.isInteger(row.stock) && row.stock > 0 ? row.stock : 0,
    };
  });
}

export function mapDbReview(row: DbReviewRow): Review | null {
  if (row.status !== "approved") return null;
  if (!Number.isInteger(row.rating) || row.rating < 1 || row.rating > 5) return null;
  const author = row.author?.trim() ?? "";
  if (!author) return null;

  return {
    id: row.id,
    productId: row.product_id,
    author,
    rating: row.rating,
    title: row.title?.trim() ?? "",
    body: row.body?.trim() ?? "",
    createdAt: toIsoDate(row.created_at),
    verified: Boolean(row.verified),
  };
}

export function mapDbProduct(
  row: DbProductRow,
  deps: {
    categorySlugById: Map<string, string>;
    images: DbProductImageRow[];
    variants: DbProductVariantRow[];
    reviews: Review[];
  },
): Product | null {
  if (row.status !== "published") return null;

  const slug = row.slug?.trim() ?? "";
  const name = row.name?.trim() ?? "";
  if (!slug || !name || !KEBAB_CASE_REGEX.test(slug)) return null;

  const variants = mapDbVariants(deps.variants, slug);
  // Incomplete products without any active priced variant cannot be displayed or priced safely.
  if (variants.length === 0) return null;

  const images = mapDbImages(deps.images, name);
  const categorySlug =
    (row.category_id && deps.categorySlugById.get(row.category_id)) || UNCATEGORIZED_SLUG;

  const reviewCount = deps.reviews.length;
  const ratingAverage =
    reviewCount > 0
      ? Math.round((deps.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10) / 10
      : 0;

  return {
    id: row.id,
    slug,
    name,
    shortDescription: row.short_description?.trim() ?? "",
    description: row.description?.trim() ?? "",
    categorySlug,
    images,
    variants,
    badges: normalizeBadges(row.badges),
    material: row.material?.trim() ?? "",
    dimensions: row.dimensions?.trim() ?? "",
    care: row.care?.trim() ?? "",
    rating: {
      average: ratingAverage,
      count: reviewCount,
    },
    isNew: Boolean(row.is_new),
    isFeatured: Boolean(row.is_featured),
    isBestSeller: Boolean(row.is_best_seller),
    createdAt: toIsoDate(row.created_at),
  };
}
