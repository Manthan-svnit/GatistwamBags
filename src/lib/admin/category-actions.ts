"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import {
  categoryFormSchema,
  createAdminCategory,
  deleteAdminCategory,
  reorderAdminCategory,
  setAdminCategoryActive,
  updateAdminCategory,
  type AdminCategoriesClient,
} from "./categories";

export type CategoryActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const uuidSchema = z.string().uuid("Invalid category id");
const directionSchema = z.enum(["up", "down"]);

function revalidateCategoryPaths(slugs: string[] = []) {
  revalidatePath("/admin/categories");
  revalidatePath("/");
  revalidatePath("/collections/all");
  revalidatePath("/sitemap.xml");
  for (const slug of slugs) {
    if (slug) {
      revalidatePath(`/collections/${slug}`);
    }
  }
}

function collectFieldErrors(error: z.ZodError): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}

export async function createCategoryAction(rawInput: unknown): Promise<CategoryActionResult> {
  await requireAdmin({ next: "/admin/categories" });

  const parsed = categoryFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error),
    };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await createAdminCategory(
    supabase as unknown as AdminCategoriesClient,
    parsed.data,
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateCategoryPaths([result.category.slug]);
  return { ok: true, message: `Added "${result.category.name}".` };
}

export async function updateCategoryAction(
  id: string,
  previousSlug: string,
  rawInput: unknown,
): Promise<CategoryActionResult> {
  await requireAdmin({ next: "/admin/categories" });

  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid category id." };
  }

  const parsed = categoryFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please fix the highlighted fields.",
      fieldErrors: collectFieldErrors(parsed.error),
    };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await updateAdminCategory(
    supabase as unknown as AdminCategoriesClient,
    idCheck.data,
    parsed.data,
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateCategoryPaths([previousSlug, result.category.slug]);
  return { ok: true, message: `Saved "${result.category.name}".` };
}

export async function toggleCategoryVisibilityAction(
  id: string,
  isActive: boolean,
  slug: string,
): Promise<CategoryActionResult> {
  await requireAdmin({ next: "/admin/categories" });

  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid category id." };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await setAdminCategoryActive(
    supabase as unknown as AdminCategoriesClient,
    idCheck.data,
    Boolean(isActive),
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateCategoryPaths([slug]);
  return { ok: true, message: isActive ? "Category is now visible." : "Category is now hidden." };
}

export async function reorderCategoryAction(
  id: string,
  direction: "up" | "down",
): Promise<CategoryActionResult> {
  await requireAdmin({ next: "/admin/categories" });

  const idCheck = uuidSchema.safeParse(id);
  const dirCheck = directionSchema.safeParse(direction);
  if (!idCheck.success || !dirCheck.success) {
    return { ok: false, error: "Invalid reorder request." };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await reorderAdminCategory(
    supabase as unknown as AdminCategoriesClient,
    idCheck.data,
    dirCheck.data,
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateCategoryPaths();
  return { ok: true, message: "Order updated." };
}

export async function deleteCategoryAction(
  id: string,
  slug: string,
): Promise<CategoryActionResult> {
  await requireAdmin({ next: "/admin/categories" });

  const idCheck = uuidSchema.safeParse(id);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid category id." };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await deleteAdminCategory(
    supabase as unknown as AdminCategoriesClient,
    idCheck.data,
  );
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidateCategoryPaths([slug]);
  return { ok: true, message: "Category deleted." };
}
