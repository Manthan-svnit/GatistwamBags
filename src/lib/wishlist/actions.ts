"use server";

import { z } from "zod";
import { maxWishlistItems } from "@/config/shop";
import { catalog, type Product } from "@/lib/catalog";

const WishlistIdsSchema = z.array(z.string().min(1).max(64)).max(maxWishlistItems);

export async function resolveWishlistAction(
  input: unknown,
): Promise<{ ok: true; products: Product[] } | { ok: false; error: "invalid" }> {
  const parsed = WishlistIdsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }

  const products = await catalog.getProductsByIds(parsed.data);
  return { ok: true, products };
}
