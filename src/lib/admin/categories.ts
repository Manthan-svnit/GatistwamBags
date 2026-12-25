import { z } from "zod";

export const CATEGORY_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string | null;
  imagePublicId: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DbAdminCategoryRow {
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

interface DbError {
  message: string;
  code?: string;
}

export interface AdminCategoriesClient {
  from(table: string): {
    select(
      columns: string,
      options?: { count?: "exact"; head?: boolean },
    ): {
      eq(column: string, value: string | boolean): Promise<{
        data: unknown[] | null;
        count?: number | null;
        error: DbError | null;
      }>;
      order(
        column: string,
        options?: { ascending?: boolean },
      ): {
        order(
          column: string,
          options?: { ascending?: boolean },
        ): Promise<{ data: unknown[] | null; error: DbError | null }>;
      } & PromiseLike<{ data: unknown[] | null; error: DbError | null }>;
    } & PromiseLike<{ data: unknown[] | null; error: DbError | null }>;
    insert(values: Record<string, unknown>): {
      select(columns: string): {
        single(): Promise<{ data: unknown | null; error: DbError | null }>;
      };
    };
    update(values: Record<string, unknown>): {
      eq(column: string, value: string): Promise<{ error: DbError | null }> & {
        select(columns: string): {
          single(): Promise<{ data: unknown | null; error: DbError | null }>;
        };
      };
    };
    delete(): {
      eq(column: string, value: string): Promise<{ error: DbError | null }>;
    };
  };
}

function emptyToNull(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export const cloudinaryUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid Cloudinary URL")
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return (
          parsed.protocol === "https:" &&
          parsed.hostname === "res.cloudinary.com" &&
          parsed.pathname.includes("/image/upload/")
        );
      } catch {
        return false;
      }
    },
    { message: "Image URL must be an https://res.cloudinary.com/.../image/upload/... link" },
  );

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(80, "Keep name under 80 characters"),
  slug: z
    .string()
    .trim()
    .regex(CATEGORY_SLUG_REGEX, "Slug must be lowercase letters, numbers, and hyphens only"),
  description: z.preprocess(
    emptyToNull,
    z.string().max(400, "Keep description under 400 characters").nullable().optional(),
  ),
  imageUrl: z.preprocess(emptyToNull, cloudinaryUrlSchema.nullable().optional()),
  sortOrder: z.preprocess(
    (value) => (value === "" || value === undefined || value === null ? 0 : Number(value)),
    z.number().int("Sort order must be a whole number").min(0, "Sort order cannot be negative"),
  ),
  isActive: z.boolean().default(true),
});

export type CategoryFormInput = z.infer<typeof categoryFormSchema>;

export function slugifyCategoryName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function deriveCloudinaryPublicId(imageUrl: string): string {
  const parsed = new URL(imageUrl);
  const marker = "/image/upload/";
  const idx = parsed.pathname.indexOf(marker);
  let rest = idx === -1 ? parsed.pathname.replace(/^\/+/, "") : parsed.pathname.slice(idx + marker.length);
  rest = rest.replace(/^v\d+\//, "");
  rest = rest.replace(/\.[a-z0-9]+$/i, "");
  return rest;
}

export function mapAdminCategoryRow(row: DbAdminCategoryRow, productCount = 0): AdminCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    imageUrl: row.image_url,
    imagePublicId: row.image_public_id,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    productCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function friendlyDbError(action: string, error: DbError): string {
  if (error.code === "23505") {
    return "A category with this slug already exists.";
  }
  return `Could not ${action}: ${error.message}`;
}

export async function listAdminCategories(client: AdminCategoriesClient): Promise<AdminCategory[]> {
  const [catResult, prodResult] = await Promise.all([
    client
      .from("categories")
      .select("id, slug, name, description, image_url, image_public_id, sort_order, is_active, created_at, updated_at")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    client.from("products").select("category_id"),
  ]);

  if (catResult.error) {
    throw new Error(`Could not load categories: ${catResult.error.message}`);
  }
  if (prodResult.error) {
    throw new Error(`Could not load product counts: ${prodResult.error.message}`);
  }

  const counts = new Map<string, number>();
  for (const row of (prodResult.data ?? []) as Array<{ category_id: string | null }>) {
    if (!row.category_id) continue;
    counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
  }

  const rows = (catResult.data ?? []) as DbAdminCategoryRow[];
  return rows.map((row) => mapAdminCategoryRow(row, counts.get(row.id) ?? 0));
}

export async function createAdminCategory(
  client: AdminCategoriesClient,
  input: CategoryFormInput,
): Promise<{ ok: true; category: AdminCategory } | { ok: false; error: string }> {
  const imageUrl = input.imageUrl ?? null;
  const imagePublicId = imageUrl ? deriveCloudinaryPublicId(imageUrl) : null;

  const { data, error } = await client
    .from("categories")
    .insert({
      slug: input.slug,
      name: input.name,
      description: input.description ?? null,
      image_url: imageUrl,
      image_public_id: imagePublicId,
      sort_order: input.sortOrder,
      is_active: input.isActive,
    })
    .select("id, slug, name, description, image_url, image_public_id, sort_order, is_active, created_at, updated_at")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error ? friendlyDbError("create category", error) : "Could not create category.",
    };
  }

  return { ok: true, category: mapAdminCategoryRow(data as DbAdminCategoryRow, 0) };
}

export async function updateAdminCategory(
  client: AdminCategoriesClient,
  id: string,
  input: CategoryFormInput,
): Promise<{ ok: true; category: AdminCategory } | { ok: false; error: string }> {
  const imageUrl = input.imageUrl ?? null;
  const imagePublicId = imageUrl ? deriveCloudinaryPublicId(imageUrl) : null;

  const { data, error } = await client
    .from("categories")
    .update({
      slug: input.slug,
      name: input.name,
      description: input.description ?? null,
      image_url: imageUrl,
      image_public_id: imagePublicId,
      sort_order: input.sortOrder,
      is_active: input.isActive,
    })
    .eq("id", id)
    .select("id, slug, name, description, image_url, image_public_id, sort_order, is_active, created_at, updated_at")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error ? friendlyDbError("update category", error) : "Could not update category.",
    };
  }

  return { ok: true, category: mapAdminCategoryRow(data as DbAdminCategoryRow, 0) };
}

export async function setAdminCategoryActive(
  client: AdminCategoriesClient,
  id: string,
  isActive: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await client
    .from("categories")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) {
    return { ok: false, error: friendlyDbError("update visibility", error) };
  }
  return { ok: true };
}

export async function reorderAdminCategory(
  client: AdminCategoriesClient,
  id: string,
  direction: "up" | "down",
): Promise<{ ok: true } | { ok: false; error: string }> {
  const categories = await listAdminCategories(client);
  const index = categories.findIndex((cat) => cat.id === id);
  if (index === -1) {
    return { ok: false, error: "Category not found." };
  }

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= categories.length) {
    return { ok: true };
  }

  const reordered = [...categories];
  const [moved] = reordered.splice(index, 1);
  reordered.splice(targetIndex, 0, moved);

  // Normalize sequential sort orders so ties never break reordering
  for (let i = 0; i < reordered.length; i += 1) {
    const item = reordered[i];
    if (item.sortOrder === i) continue;
    const { error } = await client.from("categories").update({ sort_order: i }).eq("id", item.id);
    if (error) {
      return { ok: false, error: friendlyDbError("reorder categories", error) };
    }
  }

  return { ok: true };
}

export async function deleteAdminCategory(
  client: AdminCategoriesClient,
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const productCheck = await client
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  if (productCheck.error) {
    return { ok: false, error: friendlyDbError("check linked products", productCheck.error) };
  }

  const count = productCheck.count ?? productCheck.data?.length ?? 0;
  if (count > 0) {
    return {
      ok: false,
      error: `Cannot delete this category because ${count} ${count === 1 ? "product is" : "products are"} assigned to it. Reassign or remove ${count === 1 ? "that product" : "those products"} first.`,
    };
  }

  const { error } = await client.from("categories").delete().eq("id", id);
  if (error) {
    return { ok: false, error: friendlyDbError("delete category", error) };
  }

  return { ok: true };
}
