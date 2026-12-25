import { z } from "zod";
import { CATEGORY_SLUG_REGEX } from "./categories";

export type ProductStatus = "draft" | "published" | "archived";

export interface AdminVariant {
  id: string;
  productId: string;
  sku: string | null;
  label: string;
  color: string;
  size: string;
  pricePaise: number | null;
  mrpPaise: number | null;
  stock: number;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminProductImage {
  id: string;
  url: string;
  alt: string;
  sortOrder: number;
}

export interface AdminProductSummary {
  id: string;
  slug: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  status: ProductStatus;
  imageUrl: string | null;
  imageCount: number;
  variantCount: number;
  activeVariantCount: number;
  minPricePaise: number | null;
  maxPricePaise: number | null;
  totalStock: number;
  isNew: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  updatedAt: string;
}

export interface AdminProductDetail {
  id: string;
  slug: string;
  name: string;
  categoryId: string | null;
  shortDescription: string;
  description: string;
  material: string;
  dimensions: string;
  care: string;
  badges: string[];
  isNew: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  status: ProductStatus;
  images: AdminProductImage[];
  variants: AdminVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminCategoryOption {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

interface DbError {
  message: string;
  code?: string;
}

export interface AdminProductsClient {
  from(table: string): {
    select(columns: string): {
      eq(
        column: string,
        value: string,
      ): {
        maybeSingle(): Promise<{ data: unknown | null; error: DbError | null }>;
        order(
          column: string,
          options?: { ascending?: boolean },
        ): Promise<{ data: unknown[] | null; error: DbError | null }>;
      } & PromiseLike<{ data: unknown[] | null; error: DbError | null }>;
      order(
        column: string,
        options?: { ascending?: boolean },
      ): Promise<{ data: unknown[] | null; error: DbError | null }>;
    } & PromiseLike<{ data: unknown[] | null; error: DbError | null }>;
    update(values: Record<string, unknown>): {
      eq(column: string, value: string): {
        select(columns: string): {
          single(): Promise<{ data: unknown | null; error: DbError | null }>;
        };
      } & PromiseLike<{ error: DbError | null }>;
    };
  };
  rpc(
    fn: string,
    params: Record<string, unknown>,
  ): Promise<{ data: unknown | null; error: DbError | null }>;
}

const PG_INT_MAX = BigInt(2_147_483_647);
const RUPEE_INPUT_REGEX = /^\d+(?:\.\d{1,2})?$/;
const WHOLE_NUMBER_REGEX = /^\d+$/;

export function parseRupeesToPaise(
  raw: string | number | null | undefined,
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (raw === null || raw === undefined) {
    return { ok: true, value: null };
  }
  const str = String(raw).trim();
  if (str === "") {
    return { ok: true, value: null };
  }
  if (!RUPEE_INPUT_REGEX.test(str)) {
    return { ok: false, error: "Enter a non-negative amount with up to 2 decimal places" };
  }

  const [wholePart, fracPart = ""] = str.split(".");
  const paddedFrac = fracPart.padEnd(2, "0");
  const paise = BigInt(wholePart) * BigInt(100) + BigInt(paddedFrac);
  if (paise > PG_INT_MAX) {
    return { ok: false, error: "Amount is too large" };
  }

  return { ok: true, value: Number(paise) };
}

export function formatPaiseForInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "";
  const whole = Math.floor(paise / 100);
  const rem = paise % 100;
  if (rem === 0) return String(whole);
  return `${whole}.${String(rem).padStart(2, "0")}`;
}

export const variantFormSchema = z
  .object({
    id: z.string().uuid().optional().or(z.literal("")),
    sku: z.string().trim().max(64, "Keep SKU under 64 characters").optional().default(""),
    label: z.string().trim().max(100, "Keep label under 100 characters").optional().default(""),
    color: z.string().trim().max(60, "Keep colour under 60 characters").optional().default(""),
    size: z.string().trim().max(60, "Keep size under 60 characters").optional().default(""),
    priceRupees: z.string().trim().optional().default(""),
    mrpRupees: z.string().trim().optional().default(""),
    stock: z
      .string()
      .trim()
      .refine((v) => v === "" || WHOLE_NUMBER_REGEX.test(v), {
        message: "Stock must be a whole number (0 or more)",
      })
      .transform((v) => (v === "" ? 0 : Number.parseInt(v, 10))),
    sortOrder: z
      .union([z.number().int().min(0), z.string()])
      .optional()
      .transform((v) => {
        if (v === undefined || v === "") return 0;
        const n = typeof v === "number" ? v : Number.parseInt(v, 10);
        return Number.isFinite(n) && n >= 0 ? n : 0;
      }),
    isActive: z.boolean().default(true),
  })
  .superRefine((variant, ctx) => {
    const price = parseRupeesToPaise(variant.priceRupees);
    if (!price.ok) {
      ctx.addIssue({ code: "custom", path: ["priceRupees"], message: price.error });
    }

    const mrp = parseRupeesToPaise(variant.mrpRupees);
    if (!mrp.ok) {
      ctx.addIssue({ code: "custom", path: ["mrpRupees"], message: mrp.error });
    }

    if (
      price.ok &&
      mrp.ok &&
      price.value !== null &&
      mrp.value !== null &&
      mrp.value <= price.value
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["mrpRupees"],
        message: "MRP must be greater than selling price",
      });
    }
  });

export type VariantFormInput = z.input<typeof variantFormSchema>;

export const productFormSchema = z
  .object({
    id: z.string().uuid().optional().or(z.literal("")),
    name: z.string().trim().min(1, "Product name is required").max(160, "Keep name under 160 characters"),
    slug: z
      .string()
      .trim()
      .regex(CATEGORY_SLUG_REGEX, "Slug must be lowercase letters, numbers, and hyphens only"),
    categoryId: z.string().uuid("Select a valid category").nullable().optional().or(z.literal("")),
    shortDescription: z.string().trim().max(500).optional().default(""),
    description: z.string().trim().max(5000).optional().default(""),
    material: z.string().trim().max(120).optional().default(""),
    dimensions: z.string().trim().max(160).optional().default(""),
    care: z.string().trim().max(500).optional().default(""),
    badges: z.array(z.enum(["new", "handmade", "eco"])).default([]),
    isNew: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    status: z.enum(["draft", "published", "archived"]).default("draft"),
    variants: z.array(variantFormSchema).default([]),
  })
  .superRefine((product, ctx) => {
    if (product.status !== "published") return;

    const categoryId = product.categoryId || null;
    if (!categoryId) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryId"],
        message: "Select a category before publishing.",
      });
    }

    const hasActivePricedVariant = product.variants.some((variant) => {
      if (!variant.isActive) return false;
      const parsedPrice = parseRupeesToPaise(variant.priceRupees);
      return parsedPrice.ok && parsedPrice.value !== null && parsedPrice.value > 0;
    });

    if (!hasActivePricedVariant) {
      ctx.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Add at least one active variant with a price greater than ₹0 before publishing.",
      });
    }
  });

export type ProductFormInput = z.input<typeof productFormSchema>;

export function getPublishBlockers(input: {
  name: string;
  slug: string;
  categoryId: string | null | undefined;
  variants: Array<{ isActive: boolean; priceRupees: string }>;
}): string[] {
  const blockers: string[] = [];

  if (!input.name.trim()) {
    blockers.push("Product name is required.");
  }
  if (!input.slug.trim() || !CATEGORY_SLUG_REGEX.test(input.slug.trim())) {
    blockers.push("Valid kebab-case slug is required.");
  }
  if (!input.categoryId) {
    blockers.push("A category must be selected.");
  }

  const hasActivePriced = input.variants.some((variant) => {
    if (!variant.isActive) return false;
    const parsed = parseRupeesToPaise(variant.priceRupees);
    return parsed.ok && parsed.value !== null && parsed.value > 0;
  });

  if (!hasActivePriced) {
    blockers.push("At least one active variant with a price greater than ₹0 is required.");
  }

  return blockers;
}

interface RawProductRow {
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
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

interface RawVariantRow {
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
}

interface RawImageRow {
  id: string;
  product_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

interface RawCategoryRow {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}

function friendlyProductError(action: string, error: DbError): string {
  if (error.code === "23505") {
    if (error.message.includes("sku")) {
      return "A variant with that SKU already exists.";
    }
    return "A product with this slug already exists.";
  }
  return `Could not ${action}: ${error.message}`;
}

export async function listAdminProducts(
  client: AdminProductsClient,
  filters?: { q?: string; status?: string; categoryId?: string },
): Promise<{ products: AdminProductSummary[]; categories: AdminCategoryOption[] }> {
  const [prodRes, catRes, varRes, imgRes] = await Promise.all([
    client
      .from("products")
      .select(
        "id, slug, name, category_id, status, is_new, is_featured, is_best_seller, updated_at",
      )
      .order("updated_at", { ascending: false }),
    client
      .from("categories")
      .select("id, name, slug, is_active")
      .order("sort_order", { ascending: true }),
    client
      .from("product_variants")
      .select("id, product_id, price_paise, stock, is_active"),
    client
      .from("product_images")
      .select("id, product_id, url, sort_order")
      .order("sort_order", { ascending: true }),
  ]);

  if (prodRes.error) throw new Error(`Could not load products: ${prodRes.error.message}`);
  if (catRes.error) throw new Error(`Could not load categories: ${catRes.error.message}`);
  if (varRes.error) throw new Error(`Could not load variants: ${varRes.error.message}`);
  if (imgRes.error) throw new Error(`Could not load images: ${imgRes.error.message}`);

  const categories = (catRes.data ?? []) as RawCategoryRow[];
  const categoryById = new Map(categories.map((c) => [c.id, c.name]));

  const variantsByProduct = new Map<string, RawVariantRow[]>();
  for (const v of (varRes.data ?? []) as RawVariantRow[]) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push(v);
    variantsByProduct.set(v.product_id, list);
  }

  const imagesByProduct = new Map<string, RawImageRow[]>();
  for (const img of (imgRes.data ?? []) as RawImageRow[]) {
    const list = imagesByProduct.get(img.product_id) ?? [];
    list.push(img);
    imagesByProduct.set(img.product_id, list);
  }

  const query = filters?.q?.trim().toLowerCase() ?? "";
  const statusFilter = filters?.status?.trim() ?? "";
  const categoryFilter = filters?.categoryId?.trim() ?? "";

  const summaries: AdminProductSummary[] = ((prodRes.data ?? []) as RawProductRow[])
    .filter((row) => {
      if (statusFilter && statusFilter !== "all" && row.status !== statusFilter) return false;
      if (categoryFilter && categoryFilter !== "all") {
        if (categoryFilter === "uncategorized") {
          if (row.category_id !== null) return false;
        } else if (row.category_id !== categoryFilter) {
          return false;
        }
      }
      if (query) {
        const haystack = `${row.name} ${row.slug}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .map((row) => {
      const variants = variantsByProduct.get(row.id) ?? [];
      const activeVariants = variants.filter((v) => v.is_active);
      const priced = activeVariants
        .map((v) => v.price_paise)
        .filter((p): p is number => p !== null && p > 0);
      const images = imagesByProduct.get(row.id) ?? [];

      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        categoryId: row.category_id,
        categoryName: row.category_id ? (categoryById.get(row.category_id) ?? null) : null,
        status: row.status,
        imageUrl: images[0]?.url ?? null,
        imageCount: images.length,
        variantCount: variants.length,
        activeVariantCount: activeVariants.length,
        minPricePaise: priced.length > 0 ? Math.min(...priced) : null,
        maxPricePaise: priced.length > 0 ? Math.max(...priced) : null,
        totalStock: activeVariants.reduce((sum, v) => sum + (v.stock ?? 0), 0),
        isNew: row.is_new,
        isFeatured: row.is_featured,
        isBestSeller: row.is_best_seller,
        updatedAt: row.updated_at,
      };
    });

  return {
    products: summaries,
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      isActive: c.is_active,
    })),
  };
}

export async function getAdminProductCategories(
  client: AdminProductsClient,
): Promise<AdminCategoryOption[]> {
  const catRes = await client
    .from("categories")
    .select("id, name, slug, is_active")
    .order("sort_order", { ascending: true });
  if (catRes.error) {
    throw new Error(`Could not load categories: ${catRes.error.message}`);
  }
  return ((catRes.data ?? []) as RawCategoryRow[]).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    isActive: c.is_active,
  }));
}

export async function getAdminProductById(
  client: AdminProductsClient,
  id: string,
): Promise<AdminProductDetail | null> {
  const prodRes = await client
    .from("products")
    .select(
      "id, slug, name, category_id, short_description, description, material, dimensions, care, badges, is_new, is_featured, is_best_seller, status, created_at, updated_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (prodRes.error) {
    throw new Error(`Could not load product: ${prodRes.error.message}`);
  }
  const row = prodRes.data as RawProductRow | null;
  if (!row) return null;

  const [varRes, imgRes] = await Promise.all([
    client
      .from("product_variants")
      .select("id, product_id, sku, label, color, size, price_paise, mrp_paise, stock, sort_order, is_active")
      .eq("product_id", row.id)
      .order("sort_order", { ascending: true }),
    client
      .from("product_images")
      .select("id, product_id, url, alt, sort_order")
      .eq("product_id", row.id)
      .order("sort_order", { ascending: true }),
  ]);

  if (varRes.error) throw new Error(`Could not load variants: ${varRes.error.message}`);
  if (imgRes.error) throw new Error(`Could not load images: ${imgRes.error.message}`);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    categoryId: row.category_id,
    shortDescription: row.short_description ?? "",
    description: row.description ?? "",
    material: row.material ?? "",
    dimensions: row.dimensions ?? "",
    care: row.care ?? "",
    badges: row.badges ?? [],
    isNew: row.is_new,
    isFeatured: row.is_featured,
    isBestSeller: row.is_best_seller,
    status: row.status,
    images: ((imgRes.data ?? []) as RawImageRow[]).map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt ?? row.name,
      sortOrder: img.sort_order,
    })),
    variants: ((varRes.data ?? []) as RawVariantRow[]).map((v) => ({
      id: v.id,
      productId: v.product_id,
      sku: v.sku,
      label: v.label ?? "",
      color: v.color ?? "",
      size: v.size ?? "",
      pricePaise: v.price_paise,
      mrpPaise: v.mrp_paise,
      stock: v.stock,
      sortOrder: v.sort_order,
      isActive: v.is_active,
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function saveAdminProductWithVariants(
  client: AdminProductsClient,
  parsed: z.infer<typeof productFormSchema>,
): Promise<{ ok: true; productId: string } | { ok: false; error: string }> {
  const productPayload = {
    id: parsed.id || null,
    slug: parsed.slug,
    name: parsed.name,
    category_id: parsed.categoryId || null,
    short_description: parsed.shortDescription || null,
    description: parsed.description || null,
    material: parsed.material || null,
    dimensions: parsed.dimensions || null,
    care: parsed.care || null,
    badges: parsed.badges,
    is_new: parsed.isNew,
    is_featured: parsed.isFeatured,
    is_best_seller: parsed.isBestSeller,
    status: parsed.status,
  };

  const variantsPayload = parsed.variants.map((variant, index) => {
    const price = parseRupeesToPaise(variant.priceRupees);
    const mrp = parseRupeesToPaise(variant.mrpRupees);
    return {
      id: variant.id || null,
      sku: variant.sku || null,
      label: variant.label || null,
      color: variant.color || null,
      size: variant.size || null,
      price_paise: price.ok ? price.value : null,
      mrp_paise: mrp.ok ? mrp.value : null,
      stock: variant.stock,
      sort_order: variant.sortOrder ?? index,
      is_active: variant.isActive,
    };
  });

  const { data, error } = await client.rpc("save_product_with_variants", {
    p_product: productPayload,
    p_variants: variantsPayload,
  });

  if (error || typeof data !== "string") {
    return {
      ok: false,
      error: error ? friendlyProductError("save product", error) : "Could not save product.",
    };
  }

  return { ok: true, productId: data };
}

export async function setAdminProductStatus(
  client: AdminProductsClient,
  id: string,
  status: ProductStatus,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await client.from("products").update({ status }).eq("id", id);
  if (error) {
    return { ok: false, error: friendlyProductError("update product status", error) };
  }
  return { ok: true };
}
