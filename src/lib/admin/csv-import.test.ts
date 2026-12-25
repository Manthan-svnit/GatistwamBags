import { describe, expect, it, vi } from "vitest";
import {
  applyCsvImport,
  buildCsvImportPreview,
  CSV_HEADERS,
  CSV_TEMPLATE,
  MAX_CSV_ROWS,
  parseCsvMatrix,
  type ExistingCatalogueSnapshot,
} from "./csv-import";
import type { AdminProductsClient } from "./products";

const CAT_ID = "11111111-1111-4111-8111-111111111111";
const PROD_ID = "22222222-2222-4222-8222-222222222222";
const VAR_1 = "33333333-3333-4333-8333-333333333333";
const VAR_2 = "44444444-4444-4444-8444-444444444444";

const existingSnapshot: ExistingCatalogueSnapshot = {
  categories: [{ id: CAT_ID, slug: "tote-bags", name: "Tote Bags" }],
  products: [
    {
      id: PROD_ID,
      slug: "existing-tote",
      name: "Existing Tote",
      categoryId: CAT_ID,
      shortDescription: "Original summary",
      description: "Original description",
      material: "Cotton",
      dimensions: "16 x 14 inch",
      care: "Hand wash",
      badges: ["handmade"],
      isNew: false,
      isFeatured: true,
      isBestSeller: false,
      status: "published",
      variants: [
        {
          id: VAR_1,
          productId: PROD_ID,
          sku: "EX-TOTE-M",
          label: "Medium",
          color: "Natural",
          size: "Medium",
          pricePaise: 25000,
          mrpPaise: 30000,
          stock: 8,
          sortOrder: 0,
          isActive: true,
        },
        {
          id: VAR_2,
          productId: PROD_ID,
          sku: "EX-TOTE-L",
          label: "Large",
          color: "Navy",
          size: "Large",
          pricePaise: 35000,
          mrpPaise: 40000,
          stock: 5,
          sortOrder: 1,
          isActive: true,
        },
      ],
    },
  ],
};

function createFakeCsvClient(rpcSpy = vi.fn(async () => ({ data: PROD_ID, error: null }))): AdminProductsClient {
  const tables: Record<string, unknown[]> = {
    categories: [{ id: CAT_ID, slug: "tote-bags", name: "Tote Bags" }],
    products: [
      {
        id: PROD_ID,
        slug: "existing-tote",
        name: "Existing Tote",
        category_id: CAT_ID,
        short_description: "Original summary",
        description: "Original description",
        material: "Cotton",
        dimensions: "16 x 14 inch",
        care: "Hand wash",
        badges: ["handmade"],
        is_new: false,
        is_featured: true,
        is_best_seller: false,
        status: "published",
      },
    ],
    product_variants: [
      {
        id: VAR_1,
        product_id: PROD_ID,
        sku: "EX-TOTE-M",
        label: "Medium",
        color: "Natural",
        size: "Medium",
        price_paise: 25000,
        mrp_paise: 30000,
        stock: 8,
        sort_order: 0,
        is_active: true,
      },
      {
        id: VAR_2,
        product_id: PROD_ID,
        sku: "EX-TOTE-L",
        label: "Large",
        color: "Navy",
        size: "Large",
        price_paise: 35000,
        mrp_paise: 40000,
        stock: 5,
        sort_order: 1,
        is_active: true,
      },
    ],
  };

  return {
    from(table: string) {
      const rows = tables[table] ?? [];
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
            order: async () => ({ data: rows, error: null }),
            then: <T1, T2>(
              onfulfilled?: ((v: { data: unknown[]; error: null }) => T1 | PromiseLike<T1>) | null,
              onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null,
            ) => Promise.resolve({ data: rows, error: null }).then(onfulfilled, onrejected),
          }),
          order: async () => ({ data: rows, error: null }),
          then: <T1, T2>(
            onfulfilled?: ((v: { data: unknown[]; error: null }) => T1 | PromiseLike<T1>) | null,
            onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null,
          ) => Promise.resolve({ data: rows, error: null }).then(onfulfilled, onrejected),
        }),
        update: () => ({
          eq: () => ({
            select: () => ({
              single: async () => ({ data: null, error: null }),
            }),
            then: <T1, T2>(
              onfulfilled?: ((v: { error: null }) => T1 | PromiseLike<T1>) | null,
              onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null,
            ) => Promise.resolve({ error: null }).then(onfulfilled, onrejected),
          }),
        }),
      };
    },
    rpc: rpcSpy,
  };
}

describe("CSV product importer", () => {
  it("parses quoted fields, escaped quotes, BOM, and CRLF", () => {
    const matrix = parseCsvMatrix('\uFEFFa,b,c\r\n"hello, world","say ""hi""",123\r\n');
    expect(matrix).toEqual([
      ["a", "b", "c"],
      ["hello, world", 'say "hi"', "123"],
    ]);
  });

  it("validates the built-in template and forces new products to draft", () => {
    const preview = buildCsvImportPreview(CSV_TEMPLATE, existingSnapshot);
    expect(preview.ok).toBe(true);
    expect(preview.summary.createDraft).toBe(1);
    expect(preview.products[0].finalStatus).toBe("draft");
    expect(preview.products[0].variants[0].pricePaise).toBe(24950);
    expect(preview.products[0].variants[1].pricePaise).toBe(29900);

    const publishedCsv = [
      CSV_HEADERS.join(","),
      "brand-new-bag,Brand New Bag,tote-bags,published,,,,,,,,,,BN-1,Default,,,19.99,25.00,4,true",
    ].join("\n");
    const forcedDraft = buildCsvImportPreview(publishedCsv, existingSnapshot);
    expect(forcedDraft.ok).toBe(true);
    expect(forcedDraft.products[0].finalStatus).toBe("draft");
    expect(forcedDraft.products[0].warnings.join(" ")).toMatch(/always imported as draft/i);
    expect(forcedDraft.products[0].variants[0].pricePaise).toBe(1999);
  });

  it("rejects image columns, unknown columns, and row limit overflow", () => {
    expect(buildCsvImportPreview("product_slug,name,image_url\na,A,https://x", existingSnapshot).fatalError).toMatch(
      /image columns are not supported/i,
    );
    expect(buildCsvImportPreview("product_slug,bad_col\na,1", existingSnapshot).fatalError).toMatch(
      /unknown csv column/i,
    );

    const manyRows = [
      "product_slug,name",
      ...Array.from({ length: MAX_CSV_ROWS + 1 }, (_, i) => `bag-${i},Bag ${i}`),
    ].join("\n");
    expect(buildCsvImportPreview(manyRows, existingSnapshot).fatalError).toMatch(/500/);
  });

  it("skips existing slugs by default and preserves blank cells & unlisted variants on update", async () => {
    const updateCsv = [
      CSV_HEADERS.join(","),
      "existing-tote,,,,,,,,,,,,,EX-TOTE-M,,,,275.00,,12,",
    ].join("\n");

    const skippedPreview = buildCsvImportPreview(updateCsv, existingSnapshot, {
      updateExisting: false,
    });
    expect(skippedPreview.ok).toBe(true);
    expect(skippedPreview.summary.skipExisting).toBe(1);

    const rpcSpy = vi.fn(async () => ({ data: PROD_ID, error: null }));
    const client = createFakeCsvClient(rpcSpy);
    const applied = await applyCsvImport(client, updateCsv, true);

    expect(applied).toEqual({
      ok: true,
      result: {
        createdDrafts: 0,
        updated: 1,
        skipped: 0,
        failed: [],
        touchedSlugs: ["existing-tote"],
      },
    });

    expect(rpcSpy).toHaveBeenCalledTimes(1);
    const [, params] = rpcSpy.mock.calls[0] as unknown as [string, { p_product: Record<string, unknown>; p_variants: Array<Record<string, unknown>> }];
    // Blank product cells preserved
    expect(params.p_product.name).toBe("Existing Tote");
    expect(params.p_product.short_description).toBe("Original summary");
    expect(params.p_product.status).toBe("published");
    // Unlisted variant EX-TOTE-L preserved untouched; EX-TOTE-M updated accurately
    expect(params.p_variants).toHaveLength(2);
    expect(params.p_variants[0]).toMatchObject({
      sku: "EX-TOTE-M",
      price_paise: 27500,
      mrp_paise: 30000,
      stock: 12,
      color: "Natural",
    });
    expect(params.p_variants[1]).toMatchObject({
      sku: "EX-TOTE-L",
      price_paise: 35000,
      stock: 5,
    });
  });

  it("reports per-row errors for bad slugs, unknown categories, bad stock, and MRP <= price", () => {
    const badCsv = [
      CSV_HEADERS.join(","),
      "Bad Slug!,Bad Name,no-such-cat,,,,,,,,,,,SKU-1,,,,200,150,2.5,maybe",
      "good-slug,Good Name,no-such-cat,,,,,,,,,,,SKU-2,,,,200,150,2.5,maybe",
    ].join("\n");

    const preview = buildCsvImportPreview(badCsv, existingSnapshot);
    expect(preview.ok).toBe(false);
    expect(preview.rowErrors.some((e) => e.rowNumber === 2 && e.field === "product_slug")).toBe(true);
    expect(preview.rowErrors.some((e) => e.rowNumber === 3 && e.field === "category_slug")).toBe(true);
    expect(preview.rowErrors.some((e) => e.rowNumber === 3 && e.field === "stock")).toBe(true);
    expect(preview.rowErrors.some((e) => e.rowNumber === 3 && e.field === "variant_active")).toBe(true);
  });
});
