import type { AdminProductImage } from "./products";

interface DbError {
  message: string;
  code?: string;
}

export interface AdminProductImagesClient {
  from(table: string): {
    select(columns: string): {
      eq(
        column: string,
        value: string,
      ): {
        order(
          column: string,
          options?: { ascending?: boolean },
        ): Promise<{ data: unknown[] | null; error: DbError | null }>;
      };
    };
    insert(values: Record<string, unknown>): {
      select(columns: string): {
        single(): Promise<{ data: unknown | null; error: DbError | null }>;
      };
    };
    update(values: Record<string, unknown>): {
      eq(
        column: string,
        value: string,
      ): {
        eq(column2: string, value2: string): Promise<{ error: DbError | null }>;
      };
    };
    delete(): {
      eq(
        column: string,
        value: string,
      ): {
        eq(column2: string, value2: string): Promise<{ error: DbError | null }>;
      };
    };
  };
  rpc(
    fn: string,
    params: Record<string, unknown>,
  ): Promise<{ data: unknown | null; error: DbError | null }>;
}

interface RawImageRow {
  id: string;
  product_id: string;
  public_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

export async function addAdminProductImage(
  client: AdminProductImagesClient,
  input: {
    productId: string;
    publicId: string;
    url: string;
    alt: string | null;
    productName?: string;
  },
): Promise<{ ok: true; image: AdminProductImage } | { ok: false; error: string }> {
  const existing = await client
    .from("product_images")
    .select("id, sort_order")
    .eq("product_id", input.productId)
    .order("sort_order", { ascending: true });

  if (existing.error) {
    return { ok: false, error: `Could not load current images: ${existing.error.message}` };
  }

  const rows = (existing.data ?? []) as Array<{ id: string; sort_order: number }>;
  const nextOrder = rows.length > 0 ? Math.max(...rows.map((r) => r.sort_order)) + 1 : 0;

  const { data, error } = await client
    .from("product_images")
    .insert({
      product_id: input.productId,
      public_id: input.publicId,
      url: input.url,
      alt: input.alt?.trim() || null,
      sort_order: nextOrder,
    })
    .select("id, product_id, public_id, url, alt, sort_order")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error ? `Could not save photo: ${error.message}` : "Could not save photo.",
    };
  }

  const row = data as RawImageRow;
  return {
    ok: true,
    image: {
      id: row.id,
      url: row.url,
      alt: row.alt ?? input.productName ?? "",
      sortOrder: row.sort_order,
    },
  };
}

export async function updateAdminProductImageAlt(
  client: AdminProductImagesClient,
  input: { productId: string; imageId: string; alt: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await client
    .from("product_images")
    .update({ alt: input.alt.trim() || null })
    .eq("id", input.imageId)
    .eq("product_id", input.productId);

  if (error) {
    return { ok: false, error: `Could not update alt text: ${error.message}` };
  }
  return { ok: true };
}

export async function reorderAdminProductImages(
  client: AdminProductImagesClient,
  productId: string,
  orderedImageIds: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await client.rpc("reorder_product_images", {
    p_product_id: productId,
    p_image_ids: orderedImageIds,
  });

  if (error) {
    return { ok: false, error: `Could not reorder photos: ${error.message}` };
  }
  return { ok: true };
}

// Removes the database link only. Never deletes files from Cloudinary.
export async function unlinkAdminProductImage(
  client: AdminProductImagesClient,
  productId: string,
  imageId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await client
    .from("product_images")
    .delete()
    .eq("id", imageId)
    .eq("product_id", productId);

  if (error) {
    return { ok: false, error: `Could not remove photo: ${error.message}` };
  }
  return { ok: true };
}
