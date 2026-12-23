import { z } from "zod";

const kebabCaseRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const badgeTypeSchema = z.enum(["new", "handmade", "eco"]);

export const categorySchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(kebabCaseRegex, "Slug must be kebab-case"),
  name: z.string().min(1),
  description: z.string().min(1),
  image: z.string().min(1),
  sortOrder: z.number().int().min(0),
});

export const productImageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().trim().min(1, "Image alt text is required"),
});

export const productVariantSchema = z
  .object({
    id: z.string().min(1),
    sku: z.string().min(1),
    label: z.string().min(1),
    options: z.object({
      color: z.string().min(1).optional(),
      size: z.string().min(1).optional(),
    }),
    pricePaise: z.number().int().positive(),
    mrpPaise: z.number().int().positive().optional(),
    stock: z.number().int().min(0),
  })
  .refine((variant) => variant.mrpPaise === undefined || variant.mrpPaise > variant.pricePaise, {
    message: "mrpPaise must be greater than pricePaise when present",
    path: ["mrpPaise"],
  });

export const productRatingSchema = z.object({
  average: z.number().min(0).max(5),
  count: z.number().int().min(0),
});

export const productSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(kebabCaseRegex, "Slug must be kebab-case"),
  name: z.string().min(1),
  shortDescription: z.string().min(1),
  description: z.string().min(1),
  categorySlug: z.string().regex(kebabCaseRegex, "Category slug must be kebab-case"),
  images: z.array(productImageSchema).min(1).max(4),
  variants: z.array(productVariantSchema).min(1),
  badges: z.array(badgeTypeSchema),
  material: z.string().min(1),
  dimensions: z.string().min(1),
  care: z.string().min(1),
  rating: productRatingSchema,
  isNew: z.boolean(),
  isFeatured: z.boolean(),
  isBestSeller: z.boolean(),
  createdAt: z.string().regex(isoDateRegex, "createdAt must be an ISO date string (YYYY-MM-DD)"),
});

export const reviewSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  author: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(1),
  body: z.string().min(1),
  createdAt: z.string().regex(isoDateRegex, "createdAt must be an ISO date string (YYYY-MM-DD)"),
  verified: z.boolean(),
});

export type BadgeType = z.infer<typeof badgeTypeSchema>;
export type Category = z.infer<typeof categorySchema>;
export type ProductImage = z.infer<typeof productImageSchema>;
export type ProductVariant = z.infer<typeof productVariantSchema>;
export type ProductRating = z.infer<typeof productRatingSchema>;
export type Product = z.infer<typeof productSchema>;
export type Review = z.infer<typeof reviewSchema>;
