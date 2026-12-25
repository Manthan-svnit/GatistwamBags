"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import {
  productFormSchema,
  saveAdminProductWithVariants,
  setAdminProductStatus,
  type AdminProductsClient,
} from "./products";

export type ProductActionResult =
  | { ok: true; productId?: string; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const uuidSchema = z.string().uuid("Invalid product id");

function revalidateProductPaths(slugs: string[] = []) {
  revalidatePath("/admin/products");
  revalidatePath("/");
  revalidatePath("/new");
  revalidatePath("/collections/all");
  revalidatePath("/sitemap.xml");
  for (const slug of slugs) {
    if (slug) {
      revalidatePath(`/products/${slug}`);
    }
  }
}

function collectFieldErrors(error: z.ZodError): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}

export async function saveProductAction(
  rawInput: unknown,
  previousSlug?: string,
): Promise<ProductActionResult> {
  await requireAdmin({ next: "/admin/products" });

  const parsed = productFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error),
    };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await saveAdminProductWithVariants(
    supabase as unknown as AdminProductsClient,
    parsed.data,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateProductPaths([previousSlug ?? "", parsed.data.slug]);
  revalidatePath(`/admin/products/${result.productId}`);

  return {
    ok: true,
    productId: result.productId,
    message: parsed.data.id ? `Saved "${parsed.data.name}".` : `Created "${parsed.data.name}".`,
  };
}

export async function archiveProductAction(
  id: string,
  slug: string,
): Promise<ProductActionResult> {
  await requireAdmin({ next: "/admin/products" });

  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid product id." };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await setAdminProductStatus(
    supabase as unknown as AdminProductsClient,
    idCheck.data,
    "archived",
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateProductPaths([slug]);
  revalidatePath(`/admin/products/${idCheck.data}`);
  return { ok: true, message: "Product archived." };
}

export async function restoreProductDraftAction(
  id: string,
  slug: string,
): Promise<ProductActionResult> {
  await requireAdmin({ next: "/admin/products" });

  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid product id." };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await setAdminProductStatus(
    supabase as unknown as AdminProductsClient,
    idCheck.data,
    "draft",
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateProductPaths([slug]);
  revalidatePath(`/admin/products/${idCheck.data}`);
  return { ok: true, message: "Product moved back to draft." };
}
