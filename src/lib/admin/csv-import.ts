import { CATEGORY_SLUG_REGEX } from "./categories";
import {
  formatPaiseForInput,
  parseRupeesToPaise,
  productFormSchema,
  saveAdminProductWithVariants,
  type AdminProductsClient,
  type ProductStatus,
} from "./products";

export const MAX_CSV_BYTES = 1024 * 1024; // 1 MB
export const MAX_CSV_ROWS = 500;
export const MAX_CSV_PRODUCTS = 200;

export const CSV_HEADERS = [
  "product_slug",
  "name",
  "category_slug",
  "status",
  "short_description",
  "description",
  "material",
  "dimensions",
  "care",
  "badges",
  "is_new",
  "is_featured",
  "is_best_seller",
  "variant_sku",
  "variant_label",
  "variant_color",
  "variant_size",
  "price_rupees",
  "mrp_rupees",
  "stock",
  "variant_active",
] as const;

export type CsvHeader = (typeof CSV_HEADERS)[number];

const FORBIDDEN_IMAGE_HEADERS = new Set(["image", "images", "image_url", "photo", "photos", "url"]);
const ALLOWED_HEADER_SET = new Set<string>(CSV_HEADERS);
const VALID_BADGES = new Set<"new" | "handmade" | "eco">(["new", "handmade", "eco"]);

export const CSV_TEMPLATE = [
  CSV_HEADERS.join(","),
  'cotton-everyday-tote,Cotton Everyday Tote,tote-bags,draft,"Spacious everyday cotton tote.","Stitched by hand in small batches.",Cotton,16 x 14 inch,Spot clean,"handmade,eco",true,false,false,GTW-CET-NAT-M,Natural / Medium,Natural,Medium,249.50,299.00,15,true',
  "cotton-everyday-tote,,,,,,,,,,,,,GTW-CET-NAT-L,Natural / Large,Natural,Large,299.00,349.00,10,true",
].join("\n");

export interface CsvRowError {
  rowNumber: number; // 1-based line number (header = row 1, first data row = row 2)
  field: string;
  message: string;
}

export interface ExistingCategorySnapshot {
  id: string;
  slug: string;
  name: string;
}

export interface ExistingVariantSnapshot {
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

export interface ExistingProductSnapshot {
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
  variants: ExistingVariantSnapshot[];
}

export interface ExistingCatalogueSnapshot {
  categories: ExistingCategorySnapshot[];
  products: ExistingProductSnapshot[];
}

export interface PreviewVariantItem {
  sku: string;
  label: string;
  pricePaise: number | null;
  mrpPaise: number | null;
  stock: number;
  isActive: boolean;
  isUpdate: boolean;
}

export interface PreviewProductGroup {
  slug: string;
  name: string;
  action: "create_draft" | "skip_existing" | "update_existing" | "error";
  finalStatus: ProductStatus;
  categorySlug: string | null;
  rowNumbers: number[];
  variants: PreviewVariantItem[];
  warnings: string[];
  errors: CsvRowError[];
  payload?: ReturnType<typeof productFormSchema.parse>;
}

export interface CsvImportPreview {
  ok: boolean;
  fatalError?: string;
  totalRows: number;
  rowErrors: CsvRowError[];
  products: PreviewProductGroup[];
  summary: {
    createDraft: number;
    updateExisting: number;
    skipExisting: number;
    errorProducts: number;
  };
}

export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      if (row.some((value) => value.trim().length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (inQuotes) {
    throw new Error("CSV has an unclosed quoted field.");
  }

  row.push(cell);
  if (row.some((value) => value.trim().length > 0)) {
    rows.push(row);
  }

  return rows;
}

function parseOptionalBool(
  raw: string,
  rowNumber: number,
  field: string,
  errors: CsvRowError[],
): boolean | undefined {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return undefined;
  if (trimmed === "true" || trimmed === "1" || trimmed === "yes") return true;
  if (trimmed === "false" || trimmed === "0" || trimmed === "no") return false;
  errors.push({ rowNumber, field, message: `Expected true/false (got "${raw.trim()}").` });
  return undefined;
}

function parseBadgesCell(
  raw: string,
  rowNumber: number,
  errors: CsvRowError[],
): Array<"new" | "handmade" | "eco"> | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parts = trimmed
    .split(/[,|;]/)
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  const result: Array<"new" | "handmade" | "eco"> = [];
  for (const part of parts) {
    if (!VALID_BADGES.has(part as "new" | "handmade" | "eco")) {
      errors.push({
        rowNumber,
        field: "badges",
        message: `Unknown badge "${part}". Allowed: new, handmade, eco.`,
      });
    } else if (!result.includes(part as "new" | "handmade" | "eco")) {
      result.push(part as "new" | "handmade" | "eco");
    }
  }
  return result;
}

export function buildCsvImportPreview(
  csvText: string,
  existing: ExistingCatalogueSnapshot,
  options: { updateExisting?: boolean } = {},
): CsvImportPreview {
  const byteSize = new TextEncoder().encode(csvText).byteLength;
  if (byteSize === 0 || !csvText.trim()) {
    return {
      ok: false,
      fatalError: "CSV file is empty.",
      totalRows: 0,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }
  if (byteSize > MAX_CSV_BYTES) {
    return {
      ok: false,
      fatalError: "CSV file exceeds the 1 MB limit.",
      totalRows: 0,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  let matrix: string[][];
  try {
    matrix = parseCsvMatrix(csvText);
  } catch (error) {
    return {
      ok: false,
      fatalError: error instanceof Error ? error.message : "Could not parse CSV.",
      totalRows: 0,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  if (matrix.length < 2) {
    return {
      ok: false,
      fatalError: "CSV must include a header row and at least one data row.",
      totalRows: 0,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  const rawHeaders = matrix[0].map((h) => h.trim().toLowerCase());
  const forbiddenFound = rawHeaders.filter((h) => FORBIDDEN_IMAGE_HEADERS.has(h));
  if (forbiddenFound.length > 0) {
    return {
      ok: false,
      fatalError: `Image columns are not supported in CSV import: ${forbiddenFound.join(", ")}.`,
      totalRows: 0,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  const unknownHeaders = rawHeaders.filter((h) => h && !ALLOWED_HEADER_SET.has(h));
  if (unknownHeaders.length > 0) {
    return {
      ok: false,
      fatalError: `Unknown CSV column(s): ${unknownHeaders.join(", ")}. Download the template for valid columns.`,
      totalRows: 0,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  if (!rawHeaders.includes("product_slug")) {
    return {
      ok: false,
      fatalError: 'Missing required column "product_slug".',
      totalRows: 0,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length > MAX_CSV_ROWS) {
    return {
      ok: false,
      fatalError: `CSV exceeds the maximum of ${MAX_CSV_ROWS} data rows.`,
      totalRows: dataRows.length,
      rowErrors: [],
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  const categoryBySlug = new Map(existing.categories.map((c) => [c.slug, c]));
  const categorySlugById = new Map(existing.categories.map((c) => [c.id, c.slug]));
  const existingProductBySlug = new Map(existing.products.map((p) => [p.slug, p]));
  const existingSkuOwner = new Map<string, string>();
  for (const prod of existing.products) {
    for (const v of prod.variants) {
      if (v.sku) existingSkuOwner.set(v.sku, prod.slug);
    }
  }

  const rowErrors: CsvRowError[] = [];
  const groupsMap = new Map<
    string,
    Array<{ rowNumber: number; record: Record<string, string> }>
  >();

  dataRows.forEach((cells, idx) => {
    const rowNumber = idx + 2;
    const record: Record<string, string> = {};
    rawHeaders.forEach((header, colIdx) => {
      if (header) record[header] = (cells[colIdx] ?? "").trim();
    });

    const slug = record.product_slug ?? "";
    if (!slug) {
      rowErrors.push({ rowNumber, field: "product_slug", message: "product_slug is required." });
      return;
    }
    if (!CATEGORY_SLUG_REGEX.test(slug)) {
      rowErrors.push({
        rowNumber,
        field: "product_slug",
        message: `Invalid slug "${slug}". Use lowercase letters, numbers, and hyphens.`,
      });
      return;
    }

    const list = groupsMap.get(slug) ?? [];
    list.push({ rowNumber, record });
    groupsMap.set(slug, list);
  });

  if (groupsMap.size > MAX_CSV_PRODUCTS) {
    return {
      ok: false,
      fatalError: `CSV exceeds the maximum of ${MAX_CSV_PRODUCTS} distinct products.`,
      totalRows: dataRows.length,
      rowErrors,
      products: [],
      summary: { createDraft: 0, updateExisting: 0, skipExisting: 0, errorProducts: 0 },
    };
  }

  const updateExisting = Boolean(options.updateExisting);
  const products: PreviewProductGroup[] = [];
  const seenCsvSkus = new Map<string, { slug: string; rowNumber: number }>();

  for (const [slug, entries] of groupsMap.entries()) {
    const existingProd = existingProductBySlug.get(slug);
    const localErrors: CsvRowError[] = [];
    const warnings: string[] = [];
    const rowNumbers = entries.map((e) => e.rowNumber);

    if (existingProd && !updateExisting) {
      products.push({
        slug,
        name: existingProd.name,
        action: "skip_existing",
        finalStatus: existingProd.status,
        categorySlug: existingProd.categoryId
          ? (categorySlugById.get(existingProd.categoryId) ?? null)
          : null,
        rowNumbers,
        variants: [],
        warnings: ["Existing product skipped because 'Update existing' is unchecked."],
        errors: [],
      });
      continue;
    }

    // Merge non-blank product-level cells (later non-blank rows ignored if earlier row set it; blank leaves existing unchanged)
    let name = existingProd?.name ?? "";
    let categoryId: string | null = existingProd?.categoryId ?? null;
    let shortDescription = existingProd?.shortDescription ?? "";
    let description = existingProd?.description ?? "";
    let material = existingProd?.material ?? "";
    let dimensions = existingProd?.dimensions ?? "";
    let care = existingProd?.care ?? "";
    let badges: Array<"new" | "handmade" | "eco"> = (existingProd?.badges ?? []).filter(
      (b): b is "new" | "handmade" | "eco" => VALID_BADGES.has(b as "new" | "handmade" | "eco"),
    );
    let isNew = existingProd?.isNew ?? false;
    let isFeatured = existingProd?.isFeatured ?? false;
    let isBestSeller = existingProd?.isBestSeller ?? false;
    // New products are ALWAYS draft
    let finalStatus: ProductStatus = existingProd ? existingProd.status : "draft";
    let sawCsvStatusNotDraft = false;

    for (const { rowNumber, record } of entries) {
      if (record.name) name = record.name;
      if (record.category_slug) {
        const matchedCat = categoryBySlug.get(record.category_slug);
        if (!matchedCat) {
          localErrors.push({
            rowNumber,
            field: "category_slug",
            message: `Unknown category slug "${record.category_slug}".`,
          });
        } else {
          categoryId = matchedCat.id;
        }
      }
      if (record.status) {
        const normalized = record.status.toLowerCase();
        if (normalized !== "draft" && normalized !== "published" && normalized !== "archived") {
          localErrors.push({
            rowNumber,
            field: "status",
            message: `Invalid status "${record.status}". Use draft, published, or archived.`,
          });
        } else if (!existingProd) {
          if (normalized !== "draft") sawCsvStatusNotDraft = true;
          finalStatus = "draft";
        } else {
          finalStatus = normalized;
        }
      }
      if (record.short_description) shortDescription = record.short_description;
      if (record.description) description = record.description;
      if (record.material) material = record.material;
      if (record.dimensions) dimensions = record.dimensions;
      if (record.care) care = record.care;

      const parsedBadges = parseBadgesCell(record.badges ?? "", rowNumber, localErrors);
      if (parsedBadges !== undefined) badges = parsedBadges;

      const parsedNew = parseOptionalBool(record.is_new ?? "", rowNumber, "is_new", localErrors);
      if (parsedNew !== undefined) isNew = parsedNew;
      const parsedFeatured = parseOptionalBool(
        record.is_featured ?? "",
        rowNumber,
        "is_featured",
        localErrors,
      );
      if (parsedFeatured !== undefined) isFeatured = parsedFeatured;
      const parsedBest = parseOptionalBool(
        record.is_best_seller ?? "",
        rowNumber,
        "is_best_seller",
        localErrors,
      );
      if (parsedBest !== undefined) isBestSeller = parsedBest;
    }

    if (!existingProd && sawCsvStatusNotDraft) {
      warnings.push("New products are always imported as draft.");
    }

    if (!name.trim()) {
      localErrors.push({
        rowNumber: entries[0].rowNumber,
        field: "name",
        message: "Product name is required.",
      });
    }

    // Start from ALL existing variants so unlisted variants stay completely untouched
    const existingVariantsBySku = new Map<string, ExistingVariantSnapshot>();
    const mergedVariants: Array<{
      id?: string;
      sku: string;
      label: string;
      color: string;
      size: string;
      priceRupees: string;
      mrpRupees: string;
      stock: string;
      sortOrder: number;
      isActive: boolean;
      isUpdate: boolean;
    }> = (existingProd?.variants ?? []).map((v) => {
      if (v.sku) existingVariantsBySku.set(v.sku, v);
      return {
        id: v.id,
        sku: v.sku ?? "",
        label: v.label,
        color: v.color,
        size: v.size,
        priceRupees: formatPaiseForInput(v.pricePaise),
        mrpRupees: formatPaiseForInput(v.mrpPaise),
        stock: String(v.stock),
        sortOrder: v.sortOrder,
        isActive: v.isActive,
        isUpdate: true,
      };
    });

    const mergedBySku = new Map<string, (typeof mergedVariants)[number]>();
    for (const v of mergedVariants) {
      if (v.sku) mergedBySku.set(v.sku, v);
    }

    for (const { rowNumber, record } of entries) {
      const hasVariantData = Boolean(
        record.variant_sku ||
          record.variant_label ||
          record.variant_color ||
          record.variant_size ||
          record.price_rupees ||
          record.mrp_rupees ||
          record.stock ||
          record.variant_active,
      );
      if (!hasVariantData) continue;

      const sku = record.variant_sku ?? "";
      if (sku) {
        const prevCsv = seenCsvSkus.get(sku);
        if (prevCsv) {
          localErrors.push({
            rowNumber,
            field: "variant_sku",
            message: `Duplicate SKU "${sku}" (already on row ${prevCsv.rowNumber}).`,
          });
          continue;
        }
        seenCsvSkus.set(sku, { slug, rowNumber });

        const ownerSlug = existingSkuOwner.get(sku);
        if (ownerSlug && ownerSlug !== slug) {
          localErrors.push({
            rowNumber,
            field: "variant_sku",
            message: `SKU "${sku}" already belongs to product "${ownerSlug}".`,
          });
          continue;
        }
      }

      if (record.price_rupees) {
        const p = parseRupeesToPaise(record.price_rupees);
        if (!p.ok) {
          localErrors.push({ rowNumber, field: "price_rupees", message: p.error });
        }
      }
      if (record.mrp_rupees) {
        const m = parseRupeesToPaise(record.mrp_rupees);
        if (!m.ok) {
          localErrors.push({ rowNumber, field: "mrp_rupees", message: m.error });
        }
      }
      if (record.stock && !/^\d+$/.test(record.stock)) {
        localErrors.push({
          rowNumber,
          field: "stock",
          message: `Stock must be a whole number >= 0 (got "${record.stock}").`,
        });
      }

      const activeParsed = parseOptionalBool(
        record.variant_active ?? "",
        rowNumber,
        "variant_active",
        localErrors,
      );

      const existingVariant = sku ? mergedBySku.get(sku) : undefined;
      if (existingVariant) {
        // Blank CSV cells keep existing values unchanged
        if (record.variant_label) existingVariant.label = record.variant_label;
        if (record.variant_color) existingVariant.color = record.variant_color;
        if (record.variant_size) existingVariant.size = record.variant_size;
        if (record.price_rupees) existingVariant.priceRupees = record.price_rupees;
        if (record.mrp_rupees) existingVariant.mrpRupees = record.mrp_rupees;
        if (record.stock) existingVariant.stock = record.stock;
        if (activeParsed !== undefined) existingVariant.isActive = activeParsed;
      } else {
        const created = {
          sku,
          label: record.variant_label ?? "",
          color: record.variant_color ?? "",
          size: record.variant_size ?? "",
          priceRupees: record.price_rupees ?? "",
          mrpRupees: record.mrp_rupees ?? "",
          stock: record.stock || "0",
          sortOrder: mergedVariants.length,
          isActive: activeParsed ?? true,
          isUpdate: false,
        };
        mergedVariants.push(created);
        if (sku) mergedBySku.set(sku, created);
      }
    }

    const validationResult = productFormSchema.safeParse({
      ...(existingProd ? { id: existingProd.id } : {}),
      name,
      slug,
      categoryId: categoryId ?? "",
      shortDescription,
      description,
      material,
      dimensions,
      care,
      badges,
      isNew,
      isFeatured,
      isBestSeller,
      status: finalStatus,
      variants: mergedVariants.map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        sku: v.sku,
        label: v.label,
        color: v.color,
        size: v.size,
        priceRupees: v.priceRupees,
        mrpRupees: v.mrpRupees,
        stock: v.stock,
        sortOrder: v.sortOrder,
        isActive: v.isActive,
      })),
    });

    if (!validationResult.success) {
      for (const issue of validationResult.error.issues) {
        localErrors.push({
          rowNumber: entries[0].rowNumber,
          field: issue.path.join(".") || "product",
          message: issue.message,
        });
      }
    }

    rowErrors.push(...localErrors);

    const previewVariants: PreviewVariantItem[] = mergedVariants.map((v) => {
      const p = parseRupeesToPaise(v.priceRupees);
      const m = parseRupeesToPaise(v.mrpRupees);
      return {
        sku: v.sku || "(auto)",
        label: v.label || [v.color, v.size].filter(Boolean).join(" / ") || "Default",
        pricePaise: p.ok ? p.value : null,
        mrpPaise: m.ok ? m.value : null,
        stock: /^\d+$/.test(v.stock) ? Number.parseInt(v.stock, 10) : 0,
        isActive: v.isActive,
        isUpdate: v.isUpdate,
      };
    });

    products.push({
      slug,
      name: name || slug,
      action:
        localErrors.length > 0 ? "error" : existingProd ? "update_existing" : "create_draft",
      finalStatus,
      categorySlug: categoryId ? (categorySlugById.get(categoryId) ?? null) : null,
      rowNumbers,
      variants: previewVariants,
      warnings,
      errors: localErrors,
      ...(localErrors.length === 0 && validationResult.success
        ? { payload: validationResult.data }
        : {}),
    });
  }

  const summary = {
    createDraft: products.filter((p) => p.action === "create_draft").length,
    updateExisting: products.filter((p) => p.action === "update_existing").length,
    skipExisting: products.filter((p) => p.action === "skip_existing").length,
    errorProducts: products.filter((p) => p.action === "error").length,
  };

  return {
    ok: rowErrors.length === 0,
    totalRows: dataRows.length,
    rowErrors,
    products,
    summary,
  };
}

export async function loadExistingCatalogueSnapshot(
  client: AdminProductsClient,
): Promise<ExistingCatalogueSnapshot> {
  const [catRes, prodRes, varRes] = await Promise.all([
    client.from("categories").select("id, slug, name"),
    client
      .from("products")
      .select(
        "id, slug, name, category_id, short_description, description, material, dimensions, care, badges, is_new, is_featured, is_best_seller, status",
      ),
    client
      .from("product_variants")
      .select("id, product_id, sku, label, color, size, price_paise, mrp_paise, stock, sort_order, is_active"),
  ]);

  if (catRes.error) throw new Error(`Could not load categories: ${catRes.error.message}`);
  if (prodRes.error) throw new Error(`Could not load products: ${prodRes.error.message}`);
  if (varRes.error) throw new Error(`Could not load variants: ${varRes.error.message}`);

  const variantsByProduct = new Map<string, ExistingVariantSnapshot[]>();
  for (const v of (varRes.data ?? []) as Array<{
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
  }>) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({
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
    });
    variantsByProduct.set(v.product_id, list);
  }

  const products: ExistingProductSnapshot[] = ((prodRes.data ?? []) as Array<{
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
  }>).map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    categoryId: p.category_id,
    shortDescription: p.short_description ?? "",
    description: p.description ?? "",
    material: p.material ?? "",
    dimensions: p.dimensions ?? "",
    care: p.care ?? "",
    badges: p.badges ?? [],
    isNew: p.is_new,
    isFeatured: p.is_featured,
    isBestSeller: p.is_best_seller,
    status: p.status,
    variants: variantsByProduct.get(p.id) ?? [],
  }));

  return {
    categories: (catRes.data ?? []) as ExistingCategorySnapshot[],
    products,
  };
}

export interface CsvImportApplyResult {
  createdDrafts: number;
  updated: number;
  skipped: number;
  failed: Array<{ slug: string; error: string }>;
  touchedSlugs: string[];
}

export async function applyCsvImport(
  client: AdminProductsClient,
  csvText: string,
  updateExisting: boolean,
): Promise<{ ok: true; result: CsvImportApplyResult } | { ok: false; error: string }> {
  const existing = await loadExistingCatalogueSnapshot(client);
  const preview = buildCsvImportPreview(csvText, existing, { updateExisting });

  if (preview.fatalError) {
    return { ok: false, error: preview.fatalError };
  }
  if (!preview.ok) {
    return {
      ok: false,
      error: `Fix ${preview.rowErrors.length} error(s) before importing.`,
    };
  }

  let createdDrafts = 0;
  let updated = 0;
  let skipped = 0;
  const failed: Array<{ slug: string; error: string }> = [];
  const touchedSlugs: string[] = [];

  for (const group of preview.products) {
    if (group.action === "skip_existing") {
      skipped += 1;
      continue;
    }
    if (!group.payload) {
      failed.push({ slug: group.slug, error: group.errors[0]?.message ?? "Invalid product data." });
      continue;
    }

    const saved = await saveAdminProductWithVariants(client, group.payload);
    if (!saved.ok) {
      failed.push({ slug: group.slug, error: saved.error });
      continue;
    }

    touchedSlugs.push(group.slug);
    if (group.action === "create_draft") createdDrafts += 1;
    else if (group.action === "update_existing") updated += 1;
  }

  return {
    ok: true,
    result: { createdDrafts, updated, skipped, failed, touchedSlugs },
  };
}
