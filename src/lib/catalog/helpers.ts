import { discountPercent } from "@/lib/money";
import type { Product, ProductVariant } from "./types";

function getLowestVariant(product: Product): ProductVariant {
  let lowest = product.variants[0];
  for (let i = 1; i < product.variants.length; i += 1) {
    if (product.variants[i].pricePaise < lowest.pricePaise) {
      lowest = product.variants[i];
    }
  }
  return lowest;
}

export function getPriceRange(product: Product): {
  minPaise: number;
  maxPaise: number;
  hasRange: boolean;
} {
  let minPaise = product.variants[0].pricePaise;
  let maxPaise = product.variants[0].pricePaise;

  for (let i = 1; i < product.variants.length; i += 1) {
    const price = product.variants[i].pricePaise;
    if (price < minPaise) minPaise = price;
    if (price > maxPaise) maxPaise = price;
  }

  return {
    minPaise,
    maxPaise,
    hasRange: minPaise !== maxPaise,
  };
}

export function getDisplayPrice(product: Product): {
  pricePaise: number;
  mrpPaise?: number;
} {
  const lowest = getLowestVariant(product);
  return lowest.mrpPaise !== undefined
    ? { pricePaise: lowest.pricePaise, mrpPaise: lowest.mrpPaise }
    : { pricePaise: lowest.pricePaise };
}

export function isProductInStock(product: Product): boolean {
  return product.variants.some((variant) => variant.stock > 0);
}

export function getTotalStock(product: Product): number {
  return product.variants.reduce((total, variant) => total + variant.stock, 0);
}

export function getDiscountPercentForProduct(product: Product): number {
  const display = getDisplayPrice(product);
  return discountPercent(display.pricePaise, display.mrpPaise);
}
