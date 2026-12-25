"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import { getCloudinaryEnv } from "@/lib/server-env";
import {
  signCloudinaryUpload,
  uploadedImageResultSchema,
  uploadFolderSchema,
  verifyUploadedImageMatchesFolder,
  type SignedUploadParams,
} from "./cloudinary";
import {
  addAdminProductImage,
  reorderAdminProductImages,
  unlinkAdminProductImage,
  updateAdminProductImageAlt,
  type AdminProductImagesClient,
} from "./product-images";
import type { AdminProductImage } from "./products";

const uuidSchema = z.string().uuid("Invalid id");

function revalidateMediaPaths(productId: string, productSlug?: string) {
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/products");
  revalidatePath("/");
  revalidatePath("/new");
  revalidatePath("/collections/all");
  if (productSlug) {
    revalidatePath(`/products/${productSlug}`);
  }
}

export async function getCloudinaryUploadSignatureAction(
  folder: unknown,
): Promise<{ ok: true; params: SignedUploadParams } | { ok: false; error: string }> {
  await requireAdmin({ next: "/admin" });

  const parsedFolder = uploadFolderSchema.safeParse(folder);
  if (!parsedFolder.success) {
    return { ok: false, error: "Invalid upload folder." };
  }

  let env;
  try {
    env = getCloudinaryEnv();
  } catch {
    return { ok: false, error: "Cloudinary is not configured on the server." };
  }

  const params = await signCloudinaryUpload({
    folder: parsedFolder.data,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    apiSecret: env.CLOUDINARY_API_SECRET,
  });

  return { ok: true, params };
}

export async function addProductImageAction(raw: {
  productId: string;
  productSlug?: string;
  publicId: string;
  url: string;
  alt?: string;
  format?: string;
  bytes?: number;
}): Promise<{ ok: true; image: AdminProductImage } | { ok: false; error: string }> {
  await requireAdmin({ next: "/admin/products" });

  const idCheck = uuidSchema.safeParse(raw.productId);
  if (!idCheck.success) {
    return { ok: false, error: "Invalid product id." };
  }

  const parsed = uploadedImageResultSchema.safeParse({
    publicId: raw.publicId,
    url: raw.url,
    format: raw.format,
    bytes: raw.bytes,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid uploaded image." };
  }

  let cloudName: string | undefined;
  try {
    cloudName = getCloudinaryEnv().CLOUDINARY_CLOUD_NAME;
  } catch {
    return { ok: false, error: "Cloudinary is not configured on the server." };
  }

  const verified = verifyUploadedImageMatchesFolder(parsed.data, "gatistwam/products", cloudName);
  if (!verified.ok) {
    return verified;
  }

  const supabase = await createSupabaseRouteClient();
  const result = await addAdminProductImage(supabase as unknown as AdminProductImagesClient, {
    productId: idCheck.data,
    publicId: parsed.data.publicId,
    url: parsed.data.url,
    alt: raw.alt?.slice(0, 200) ?? null,
  });

  if (!result.ok) return result;

  revalidateMediaPaths(idCheck.data, raw.productSlug);
  return result;
}

export async function updateProductImageAltAction(raw: {
  productId: string;
  productSlug?: string;
  imageId: string;
  alt: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin({ next: "/admin/products" });

  if (!uuidSchema.safeParse(raw.productId).success || !uuidSchema.safeParse(raw.imageId).success) {
    return { ok: false, error: "Invalid id." };
  }

  const alt = raw.alt.trim().slice(0, 200);
  const supabase = await createSupabaseRouteClient();
  const result = await updateAdminProductImageAlt(
    supabase as unknown as AdminProductImagesClient,
    { productId: raw.productId, imageId: raw.imageId, alt },
  );

  if (!result.ok) return result;

  revalidateMediaPaths(raw.productId, raw.productSlug);
  return { ok: true };
}

export async function reorderProductImagesAction(raw: {
  productId: string;
  productSlug?: string;
  orderedImageIds: string[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin({ next: "/admin/products" });

  if (!uuidSchema.safeParse(raw.productId).success) {
    return { ok: false, error: "Invalid product id." };
  }

  const idsCheck = z.array(uuidSchema).min(1).safeParse(raw.orderedImageIds);
  if (!idsCheck.success) {
    return { ok: false, error: "Invalid image order." };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await reorderAdminProductImages(
    supabase as unknown as AdminProductImagesClient,
    raw.productId,
    idsCheck.data,
  );

  if (!result.ok) return result;

  revalidateMediaPaths(raw.productId, raw.productSlug);
  return { ok: true };
}

export async function removeProductImageAction(raw: {
  productId: string;
  productSlug?: string;
  imageId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin({ next: "/admin/products" });

  if (!uuidSchema.safeParse(raw.productId).success || !uuidSchema.safeParse(raw.imageId).success) {
    return { ok: false, error: "Invalid id." };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await unlinkAdminProductImage(
    supabase as unknown as AdminProductImagesClient,
    raw.productId,
    raw.imageId,
  );

  if (!result.ok) return result;

  revalidateMediaPaths(raw.productId, raw.productSlug);
  return { ok: true };
}
