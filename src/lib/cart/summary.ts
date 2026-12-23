import { freeShippingThresholdPaise, maxQuantityPerLine } from "@/config/shop";
import type { CatalogRepository } from "@/lib/catalog";
import {
  EMPTY_CART_SUMMARY,
  type CartItem,
  type CartSummary,
  type ResolvedCartLine,
} from "./types";

export async function buildCartSummary(
  items: CartItem[],
  repo: Pick<CatalogRepository, "getProductsByIds">,
): Promise<CartSummary> {
  if (items.length === 0) {
    return { ...EMPTY_CART_SUMMARY };
  }

  const uniqueProductIds = Array.from(new Set(items.map((item) => item.productId)));
  const foundProducts = await repo.getProductsByIds(uniqueProductIds);
  const byId = new Map(foundProducts.map((product) => [product.id, product]));

  const lines: ResolvedCartLine[] = [];
  const removed: Array<{ productId: string; variantId: string }> = [];

  let itemCount = 0;
  let subtotalPaise = 0;
  let savingsPaise = 0;
  let hasOutOfStock = false;

  for (const item of items) {
    const product = byId.get(item.productId);
    const variant = product?.variants.find((candidate) => candidate.id === item.variantId);

    if (!product || !variant) {
      removed.push({ productId: item.productId, variantId: item.variantId });
      continue;
    }

    const image = product.images[0] ?? { src: "/placeholders/bag-1.svg", alt: product.name };
    const maxQuantity = Math.min(variant.stock, maxQuantityPerLine);

    if (variant.stock <= 0) {
      hasOutOfStock = true;
      lines.push({
        productId: product.id,
        variantId: variant.id,
        slug: product.slug,
        name: product.name,
        variantLabel: variant.label,
        image: { src: image.src, alt: image.alt },
        unitPricePaise: variant.pricePaise,
        ...(variant.mrpPaise !== undefined ? { mrpPaise: variant.mrpPaise } : {}),
        quantity: item.quantity,
        maxQuantity: 0,
        status: "out_of_stock",
        quantityAdjusted: false,
      });
      continue;
    }

    const clampedQuantity = Math.max(1, Math.min(item.quantity, maxQuantity));
    const quantityAdjusted = clampedQuantity !== item.quantity;

    itemCount += clampedQuantity;
    subtotalPaise += variant.pricePaise * clampedQuantity;

    if (variant.mrpPaise !== undefined && variant.mrpPaise > variant.pricePaise) {
      savingsPaise += (variant.mrpPaise - variant.pricePaise) * clampedQuantity;
    }

    lines.push({
      productId: product.id,
      variantId: variant.id,
      slug: product.slug,
      name: product.name,
      variantLabel: variant.label,
      image: { src: image.src, alt: image.alt },
      unitPricePaise: variant.pricePaise,
      ...(variant.mrpPaise !== undefined ? { mrpPaise: variant.mrpPaise } : {}),
      quantity: clampedQuantity,
      maxQuantity,
      status: "ok",
      quantityAdjusted,
    });
  }

  const amountToFreeShippingPaise = Math.max(0, freeShippingThresholdPaise - subtotalPaise);
  const qualifiesForFreeShipping = subtotalPaise > 0 && subtotalPaise >= freeShippingThresholdPaise;
  const okCount = lines.filter((line) => line.status === "ok").length;

  return {
    lines,
    removed,
    itemCount,
    subtotalPaise,
    savingsPaise,
    freeShippingThresholdPaise,
    amountToFreeShippingPaise,
    qualifiesForFreeShipping,
    canCheckout: okCount > 0 && !hasOutOfStock,
  };
}
