import { describe, expect, it, vi } from "vitest";
import {
  addAdminProductImage,
  reorderAdminProductImages,
  unlinkAdminProductImage,
  updateAdminProductImageAlt,
  type AdminProductImagesClient,
} from "./product-images";

function createFakeImagesClient(
  rpcSpy: AdminProductImagesClient["rpc"] = vi.fn(async () => ({ data: null, error: null })),
) {
  const rows: Array<{
    id: string;
    product_id: string;
    public_id: string;
    url: string;
    alt: string | null;
    sort_order: number;
  }> = [
    {
      id: "img-1",
      product_id: "prod-1",
      public_id: "gatistwam/products/1",
      url: "https://res.cloudinary.com/ept7egv6/image/upload/v1/gatistwam/products/1.jpg",
      alt: "Front",
      sort_order: 0,
    },
    {
      id: "img-2",
      product_id: "prod-1",
      public_id: "gatistwam/products/2",
      url: "https://res.cloudinary.com/ept7egv6/image/upload/v1/gatistwam/products/2.jpg",
      alt: "Back",
      sort_order: 1,
    },
  ];

  const client: AdminProductImagesClient = {
    from() {
      return {
        select: () => ({
          eq: () => ({
            order: async () => ({ data: rows, error: null }),
          }),
        }),
        insert(values: Record<string, unknown>) {
          return {
            select: () => ({
              single: async () => {
                const inserted = {
                  id: `img-${rows.length + 1}`,
                  product_id: String(values.product_id),
                  public_id: String(values.public_id),
                  url: String(values.url),
                  alt: (values.alt as string | null) ?? null,
                  sort_order: Number(values.sort_order),
                };
                rows.push(inserted);
                return { data: inserted, error: null };
              },
            }),
          };
        },
        update(values: Record<string, unknown>) {
          return {
            eq: (_c1: string, imageId: string) => ({
              eq: async () => {
                const target = rows.find((r) => r.id === imageId);
                if (target) target.alt = (values.alt as string | null) ?? "";
                return { error: null };
              },
            }),
          };
        },
        delete() {
          return {
            eq: (_c1: string, imageId: string) => ({
              eq: async () => {
                const idx = rows.findIndex((r) => r.id === imageId);
                if (idx >= 0) rows.splice(idx, 1);
                return { error: null };
              },
            }),
          };
        },
      };
    },
    rpc: rpcSpy,
  };

  return { client, rows, rpcSpy };
}

describe("admin product images helpers", () => {
  it("appends images with incremented sort_order, updates alt, reorders atomically, and unlinks only DB rows", async () => {
    const { client, rows, rpcSpy } = createFakeImagesClient();

    const added = await addAdminProductImage(client, {
      productId: "prod-1",
      publicId: "gatistwam/products/3",
      url: "https://res.cloudinary.com/ept7egv6/image/upload/v1/gatistwam/products/3.jpg",
      alt: "Side",
    });
    expect(added.ok).toBe(true);
    if (added.ok) expect(added.image.sortOrder).toBe(2);

    const altRes = await updateAdminProductImageAlt(client, {
      productId: "prod-1",
      imageId: "img-1",
      alt: "Updated front",
    });
    expect(altRes).toEqual({ ok: true });
    expect(rows[0].alt).toBe("Updated front");

    const reorderRes = await reorderAdminProductImages(client, "prod-1", [
      "img-2",
      "img-1",
      "img-3",
    ]);
    expect(reorderRes).toEqual({ ok: true });
    expect(rpcSpy).toHaveBeenCalledWith("reorder_product_images", {
      p_product_id: "prod-1",
      p_image_ids: ["img-2", "img-1", "img-3"],
    });

    const removeRes = await unlinkAdminProductImage(client, "prod-1", "img-2");
    expect(removeRes).toEqual({ ok: true });
    expect(rows.some((r) => r.id === "img-2")).toBe(false);
  });

  it("surfaces atomic reorder RPC errors", async () => {
    const failingRpc = vi.fn(async () => ({
      data: null,
      error: { message: "Image list must include every image for this product" },
    }));
    const { client } = createFakeImagesClient(failingRpc);

    const res = await reorderAdminProductImages(client, "prod-1", ["img-1"]);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/every image/i);
  });
});
