import { describe, expect, it, vi } from "vitest";
import {
  formatPaiseForInput,
  getPublishBlockers,
  listAdminProducts,
  parseRupeesToPaise,
  productFormSchema,
  saveAdminProductWithVariants,
  setAdminProductStatus,
  type AdminProductsClient,
} from "./products";

const CAT_ID = "11111111-1111-4111-8111-111111111111";
const PROD_ID = "22222222-2222-4222-8222-222222222222";
const VAR_ID = "33333333-3333-4333-8333-333333333333";

function createFakeClient(rpcHandler?: (fn: string, params: Record<string, unknown>) => Promise<{ data: unknown; error: { code?: string; message: string } | null }>): AdminProductsClient {
  const tables: Record<string, unknown[]> = {
    categories: [
      { id: CAT_ID, name: "Velvet Bags", slug: "velvet-bags", is_active: true, sort_order: 1 },
    ],
    products: [
      {
        id: PROD_ID,
        slug: "royal-x-bag",
        name: "Royal X bag",
        category_id: CAT_ID,
        status: "published",
        is_new: true,
        is_featured: true,
        is_best_seller: false,
        updated_at: "2026-12-24T00:00:00Z",
      },
      {
        id: "44444444-4444-4444-8444-444444444444",
        slug: "blue-blossom",
        name: "Blue blossom",
        category_id: null,
        status: "draft",
        is_new: false,
        is_featured: false,
        is_best_seller: false,
        updated_at: "2026-12-23T00:00:00Z",
      },
    ],
    product_variants: [
      {
        id: VAR_ID,
        product_id: PROD_ID,
        price_paise: 20000,
        stock: 10,
        is_active: true,
      },
    ],
    product_images: [
      {
        id: "img-1",
        product_id: PROD_ID,
        url: "https://res.cloudinary.com/ept7egv6/image/upload/v1/royal.jpg",
        sort_order: 0,
      },
    ],
  };

  return {
    from(table: string) {
      const rows = tables[table] ?? [];
      const chain = {
        order: async () => ({ data: rows, error: null }),
        eq: () => ({
          maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
          order: async () => ({ data: rows, error: null }),
          then: <T1, T2>(
            onfulfilled?: ((v: { data: unknown[]; error: null }) => T1 | PromiseLike<T1>) | null,
            onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null,
          ) => Promise.resolve({ data: rows, error: null }).then(onfulfilled, onrejected),
        }),
        then: <T1, T2>(
          onfulfilled?: ((v: { data: unknown[]; error: null }) => T1 | PromiseLike<T1>) | null,
          onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null,
        ) => Promise.resolve({ data: rows, error: null }).then(onfulfilled, onrejected),
      };

      return {
        select: () => chain,
        update: () => ({
          eq: () => ({
            select: () => ({
              single: async () => ({ data: rows[0] ?? null, error: null }),
            }),
            then: <T1, T2>(
              onfulfilled?: ((v: { error: null }) => T1 | PromiseLike<T1>) | null,
              onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null,
            ) => Promise.resolve({ error: null }).then(onfulfilled, onrejected),
          }),
        }),
      };
    },
    rpc: rpcHandler ?? (async () => ({ data: PROD_ID, error: null })),
  };
}

describe("admin products helpers", () => {
  it("converts rupees to integer paise with zero float rounding errors", () => {
    expect(parseRupeesToPaise("")).toEqual({ ok: true, value: null });
    expect(parseRupeesToPaise("0")).toEqual({ ok: true, value: 0 });
    expect(parseRupeesToPaise("19.99")).toEqual({ ok: true, value: 1999 });
    expect(parseRupeesToPaise("199.9")).toEqual({ ok: true, value: 19990 });
    expect(parseRupeesToPaise("1.15")).toEqual({ ok: true, value: 115 });
    expect(parseRupeesToPaise("200")).toEqual({ ok: true, value: 20000 });
    expect(parseRupeesToPaise("-5").ok).toBe(false);
    expect(parseRupeesToPaise("12.345").ok).toBe(false);
    expect(parseRupeesToPaise("abc").ok).toBe(false);

    expect(formatPaiseForInput(null)).toBe("");
    expect(formatPaiseForInput(20000)).toBe("200");
    expect(formatPaiseForInput(20050)).toBe("200.50");
    expect(formatPaiseForInput(1999)).toBe("19.99");
  });

  it("allows incomplete drafts, enforces MRP > price and non-negative whole stock, and blocks incomplete publish", () => {
    const draft = productFormSchema.safeParse({
      name: "Blue blossom",
      slug: "blue-blossom",
      categoryId: "",
      status: "draft",
      variants: [{ priceRupees: "", mrpRupees: "", stock: "0", isActive: true }],
    });
    expect(draft.success).toBe(true);

    const badMrp = productFormSchema.safeParse({
      name: "Bad MRP",
      slug: "bad-mrp",
      status: "draft",
      variants: [{ priceRupees: "200", mrpRupees: "180", stock: "5", isActive: true }],
    });
    expect(badMrp.success).toBe(false);

    const badStock = productFormSchema.safeParse({
      name: "Bad Stock",
      slug: "bad-stock",
      status: "draft",
      variants: [{ priceRupees: "200", stock: "1.5", isActive: true }],
    });
    expect(badStock.success).toBe(false);

    const incompletePublish = productFormSchema.safeParse({
      name: "Unready Bag",
      slug: "unready-bag",
      categoryId: "",
      status: "published",
      variants: [{ priceRupees: "0", stock: "5", isActive: true }],
    });
    expect(incompletePublish.success).toBe(false);

    const blockers = getPublishBlockers({
      name: "",
      slug: "Bad!",
      categoryId: null,
      variants: [{ isActive: false, priceRupees: "200" }],
    });
    expect(blockers).toHaveLength(4);
  });

  it("lists products with search, status, and category filters", async () => {
    const client = createFakeClient();

    const all = await listAdminProducts(client);
    expect(all.products).toHaveLength(2);
    expect(all.products[0]).toMatchObject({
      slug: "royal-x-bag",
      categoryName: "Velvet Bags",
      minPricePaise: 20000,
      totalStock: 10,
      imageCount: 1,
    });

    const filteredStatus = await listAdminProducts(client, { status: "draft" });
    expect(filteredStatus.products.map((p) => p.slug)).toEqual(["blue-blossom"]);

    const filteredUncat = await listAdminProducts(client, { categoryId: "uncategorized" });
    expect(filteredUncat.products.map((p) => p.slug)).toEqual(["blue-blossom"]);

    const searched = await listAdminProducts(client, { q: "royal" });
    expect(searched.products.map((p) => p.slug)).toEqual(["royal-x-bag"]);
  });

  it("saves product and variants atomically via save_product_with_variants RPC and maps errors", async () => {
    const rpcSpy = vi.fn(async () => ({ data: PROD_ID, error: null }));
    const client = createFakeClient(rpcSpy);

    const parsed = productFormSchema.parse({
      id: PROD_ID,
      name: "Royal X bag",
      slug: "royal-x-bag",
      categoryId: CAT_ID,
      status: "published",
      variants: [
        {
          id: VAR_ID,
          sku: "GTW-RX-1",
          color: "Green",
          size: "Large",
          priceRupees: "19.99",
          mrpRupees: "25.00",
          stock: "7",
          isActive: true,
        },
      ],
    });

    const result = await saveAdminProductWithVariants(client, parsed);
    expect(result).toEqual({ ok: true, productId: PROD_ID });
    expect(rpcSpy).toHaveBeenCalledWith("save_product_with_variants", {
      p_product: expect.objectContaining({
        id: PROD_ID,
        slug: "royal-x-bag",
        status: "published",
        category_id: CAT_ID,
      }),
      p_variants: [
        expect.objectContaining({
          id: VAR_ID,
          sku: "GTW-RX-1",
          price_paise: 1999,
          mrp_paise: 2500,
          stock: 7,
          is_active: true,
        }),
      ],
    });

    const dupSkuClient = createFakeClient(async () => ({
      data: null,
      error: { code: "23505", message: 'duplicate key value violates unique constraint "product_variants_sku_key"' },
    }));
    const dupResult = await saveAdminProductWithVariants(dupSkuClient, parsed);
    expect(dupResult).toEqual({ ok: false, error: "A variant with that SKU already exists." });

    const archiveResult = await setAdminProductStatus(client, PROD_ID, "archived");
    expect(archiveResult).toEqual({ ok: true });
  });
});
