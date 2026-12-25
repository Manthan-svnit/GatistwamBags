import { describe, expect, it } from "vitest";
import {
  categoryFormSchema,
  createAdminCategory,
  deleteAdminCategory,
  deriveCloudinaryPublicId,
  listAdminCategories,
  reorderAdminCategory,
  setAdminCategoryActive,
  slugifyCategoryName,
  updateAdminCategory,
  type AdminCategoriesClient,
  type DbAdminCategoryRow,
} from "./categories";

function createFakeClient(initialCategories: DbAdminCategoryRow[], productCategoryIds: Array<string | null> = []) {
  const rows = initialCategories.map((row) => ({ ...row }));
  const prodRows = productCategoryIds.map((category_id, idx) => ({ id: `p-${idx}`, category_id }));

  const client: AdminCategoriesClient = {
    from(table: string) {
      if (table === "products") {
        return {
          select(_columns: string, options?: { count?: "exact"; head?: boolean }) {
            return {
              async eq(column: string, value: string | boolean) {
                const matched = prodRows.filter(
                  (row) => (row as Record<string, unknown>)[column] === value,
                );
                return {
                  data: options?.head ? [] : matched,
                  count: matched.length,
                  error: null,
                };
              },
              order() {
                throw new Error("Unexpected order on products");
              },
              then(resolve) {
                return Promise.resolve({ data: prodRows, error: null }).then(resolve);
              },
            };
          },
          insert() {
            throw new Error("Unexpected insert on products");
          },
          update() {
            throw new Error("Unexpected update on products");
          },
          delete() {
            throw new Error("Unexpected delete on products");
          },
        };
      }

      return {
        select() {
          const ordered = [...rows].sort(
            (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name),
          );
          const orderChain = {
            order: async () => ({ data: ordered, error: null }),
            then: <T1, T2>(
              onfulfilled?: ((value: { data: unknown[] | null; error: null }) => T1 | PromiseLike<T1>) | null,
              onrejected?: ((reason: unknown) => T2 | PromiseLike<T2>) | null,
            ) => Promise.resolve({ data: ordered, error: null }).then(onfulfilled, onrejected),
          };
          return {
            eq: async () => ({ data: ordered, error: null }),
            order: () => orderChain,
            then: orderChain.then,
          };
        },
        insert(values: Record<string, unknown>) {
          return {
            select() {
              return {
                async single() {
                  if (rows.some((r) => r.slug === values.slug)) {
                    return { data: null, error: { code: "23505", message: "duplicate key" } };
                  }
                  const created: DbAdminCategoryRow = {
                    id: `cat-${rows.length + 1}`,
                    slug: String(values.slug),
                    name: String(values.name),
                    description: (values.description as string | null) ?? null,
                    image_url: (values.image_url as string | null) ?? null,
                    image_public_id: (values.image_public_id as string | null) ?? null,
                    sort_order: Number(values.sort_order ?? 0),
                    is_active: Boolean(values.is_active ?? true),
                    created_at: "2026-12-25T00:00:00Z",
                    updated_at: "2026-12-25T00:00:00Z",
                  };
                  rows.push(created);
                  return { data: created, error: null };
                },
              };
            },
          };
        },
        update(values: Record<string, unknown>) {
          return {
            eq(column: string, value: string) {
              const runUpdate = () => {
                const target = rows.find((r) => (r as unknown as Record<string, unknown>)[column] === value);
                if (!target) return { data: null, error: { message: "not found" } };
                if (
                  typeof values.slug === "string" &&
                  rows.some((r) => r.id !== target.id && r.slug === values.slug)
                ) {
                  return { data: null, error: { code: "23505", message: "duplicate key" } };
                }
                Object.assign(target, values);
                return { data: target, error: null };
              };

              let executed = false;
              let outcome: { data: unknown | null; error: { code?: string; message: string } | null } = {
                data: null,
                error: null,
              };
              const ensure = () => {
                if (!executed) {
                  executed = true;
                  outcome = runUpdate();
                }
                return outcome;
              };

              const promise = {
                then: <T1, T2>(
                  onfulfilled?: ((v: { error: { code?: string; message: string } | null }) => T1 | PromiseLike<T1>) | null,
                  onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null,
                ) => Promise.resolve({ error: ensure().error }).then(onfulfilled, onrejected),
                select() {
                  return {
                    single: async () => ensure(),
                  };
                },
              };
              return promise as never;
            },
          };
        },
        delete() {
          return {
            async eq(_column: string, value: string) {
              const idx = rows.findIndex((r) => r.id === value);
              if (idx >= 0) rows.splice(idx, 1);
              return { error: null };
            },
          };
        },
      };
    },
  };

  return { client, rows };
}

const initialRows: DbAdminCategoryRow[] = [
  {
    id: "cat-1",
    slug: "velvet-bags",
    name: "Velvet Bags",
    description: "Soft velvet bags",
    image_url: null,
    image_public_id: null,
    sort_order: 0,
    is_active: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "cat-2",
    slug: "hidden-bags",
    name: "Hidden Bags",
    description: null,
    image_url: null,
    image_public_id: null,
    sort_order: 1,
    is_active: false,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

describe("admin categories helpers", () => {
  it("validates category fields and Cloudinary URLs with zod", () => {
    expect(slugifyCategoryName("Gift Hampers & Pouches")).toBe("gift-hampers-pouches");
    expect(
      deriveCloudinaryPublicId(
        "https://res.cloudinary.com/ept7egv6/image/upload/v1798120381/gatistwam/products/classic-cotton-carry-bag-1.jpg",
      ),
    ).toBe("gatistwam/products/classic-cotton-carry-bag-1");

    expect(
      categoryFormSchema.safeParse({
        name: "Tote Bags",
        slug: "tote-bags",
        description: "",
        imageUrl: "",
        sortOrder: 0,
        isActive: true,
      }).success,
    ).toBe(true);

    expect(
      categoryFormSchema.safeParse({
        name: "Bad Slug",
        slug: "Not Kebab!",
        sortOrder: 0,
        isActive: true,
      }).success,
    ).toBe(false);

    expect(
      categoryFormSchema.safeParse({
        name: "Non Cloudinary",
        slug: "non-cloudinary",
        imageUrl: "https://example.com/bag.jpg",
        sortOrder: 0,
        isActive: true,
      }).success,
    ).toBe(false);
  });

  it("lists both visible and hidden categories with product counts", async () => {
    const { client } = createFakeClient(initialRows, ["cat-1", "cat-1", null]);
    const list = await listAdminCategories(client);

    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({ slug: "velvet-bags", isActive: true, productCount: 2 });
    expect(list[1]).toMatchObject({ slug: "hidden-bags", isActive: false, productCount: 0 });
  });

  it("creates, updates, toggles visibility, and catches duplicate slugs", async () => {
    const { client, rows } = createFakeClient(initialRows);

    const dup = await createAdminCategory(client, {
      name: "Dup",
      slug: "velvet-bags",
      sortOrder: 2,
      isActive: true,
    });
    expect(dup.ok).toBe(false);

    const created = await createAdminCategory(client, {
      name: "Jute Bags",
      slug: "jute-bags",
      description: "Natural jute",
      imageUrl:
        "https://res.cloudinary.com/ept7egv6/image/upload/v1798120381/gatistwam/products/jute-1.jpg",
      sortOrder: 2,
      isActive: true,
    });
    expect(created.ok).toBe(true);
    if (created.ok) {
      expect(created.category.imagePublicId).toBe("gatistwam/products/jute-1");
    }

    const updated = await updateAdminCategory(client, "cat-2", {
      name: "Shown Bags",
      slug: "shown-bags",
      sortOrder: 1,
      isActive: true,
    });
    expect(updated.ok).toBe(true);

    const hidden = await setAdminCategoryActive(client, "cat-1", false);
    expect(hidden.ok).toBe(true);
    expect(rows.find((r) => r.id === "cat-1")?.is_active).toBe(false);
  });

  it("reorders categories sequentially", async () => {
    const { client, rows } = createFakeClient(initialRows);
    const result = await reorderAdminCategory(client, "cat-2", "up");
    expect(result.ok).toBe(true);
    expect(rows.find((r) => r.id === "cat-2")?.sort_order).toBe(0);
    expect(rows.find((r) => r.id === "cat-1")?.sort_order).toBe(1);
  });

  it("blocks deleting a category that has products and deletes empty ones", async () => {
    const { client, rows } = createFakeClient(initialRows, ["cat-1"]);

    const blocked = await deleteAdminCategory(client, "cat-1");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.error).toMatch(/1 product is assigned/i);
    }
    expect(rows).toHaveLength(2);

    const deleted = await deleteAdminCategory(client, "cat-2");
    expect(deleted.ok).toBe(true);
    expect(rows).toHaveLength(1);
  });
});
