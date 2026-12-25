"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import {
  applyCsvImport,
  buildCsvImportPreview,
  loadExistingCatalogueSnapshot,
  type CsvImportApplyResult,
  type CsvImportPreview,
} from "./csv-import";
import type { AdminProductsClient } from "./products";

export async function previewCsvImportAction(
  csvText: string,
  updateExisting: boolean,
): Promise<CsvImportPreview> {
  await requireAdmin({ next: "/admin/products/import" });

  const supabase = await createSupabaseRouteClient();
  const existing = await loadExistingCatalogueSnapshot(supabase as unknown as AdminProductsClient);
  return buildCsvImportPreview(csvText, existing, { updateExisting });
}

export async function confirmCsvImportAction(raw: {
  csvText: string;
  updateExisting: boolean;
}): Promise<{ ok: true; result: CsvImportApplyResult } | { ok: false; error: string }> {
  await requireAdmin({ next: "/admin/products/import" });

  const supabase = await createSupabaseRouteClient();
  const outcome = await applyCsvImport(
    supabase as unknown as AdminProductsClient,
    raw.csvText,
    Boolean(raw.updateExisting),
  );

  if (!outcome.ok) return outcome;

  revalidatePath("/admin/products");
  revalidatePath("/");
  revalidatePath("/new");
  revalidatePath("/collections/all");
  revalidatePath("/sitemap.xml");
  for (const slug of outcome.result.touchedSlugs) {
    revalidatePath(`/products/${slug}`);
  }

  return outcome;
}
