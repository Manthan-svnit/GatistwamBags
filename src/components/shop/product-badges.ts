import {
  getDiscountPercentForProduct,
  getTotalStock,
  isProductInStock,
  type Product,
} from "@/lib/catalog";

export type CardBadgeKind = "soldOut" | "sale" | "new" | "handmade" | "eco" | "lowStock";

export function getCardBadges(product: Product): CardBadgeKind[] {
  if (!isProductInStock(product)) {
    return ["soldOut"];
  }

  const badges: CardBadgeKind[] = [];

  if (getDiscountPercentForProduct(product) > 0) {
    badges.push("sale");
  }

  const totalStock = getTotalStock(product);
  if (totalStock >= 1 && totalStock <= 5) {
    badges.push("lowStock");
  }

  if (product.isNew) {
    badges.push("new");
  }

  if (product.badges.includes("handmade")) {
    badges.push("handmade");
  }

  if (product.badges.includes("eco")) {
    badges.push("eco");
  }

  return badges.slice(0, 2);
}

export function getBadgeLabel(kind: CardBadgeKind, product: Product): string {
  switch (kind) {
    case "soldOut":
      return "Sold out";
    case "sale":
      return `-${getDiscountPercentForProduct(product)}%`;
    case "lowStock":
      return `Only ${getTotalStock(product)} left`;
    case "new":
      return "New";
    case "handmade":
      return "Handmade";
    case "eco":
      return "Eco-friendly";
  }
}
