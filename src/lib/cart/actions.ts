"use server";

import { catalog } from "@/lib/catalog";
import { buildCartSummary } from "./summary";
import { CartItemsSchema, type CartSummary } from "./types";

export async function resolveCartAction(
  input: unknown,
): Promise<{ ok: true; summary: CartSummary } | { ok: false; error: "invalid" }> {
  const parsed = CartItemsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }

  const summary = await buildCartSummary(parsed.data, catalog);
  return { ok: true, summary };
}
