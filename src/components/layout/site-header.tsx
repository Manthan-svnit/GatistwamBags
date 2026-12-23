"use client";

import { Header } from "@/components/layout/header";
import { useCartCount } from "@/lib/cart/hooks";
import { cartUiStore } from "@/lib/cart/ui-store";
import { useWishlistCount } from "@/lib/wishlist/hooks";

export function SiteHeader() {
  const cartCount = useCartCount();
  const wishlistCount = useWishlistCount();

  return (
    <Header
      cartCount={cartCount}
      wishlistCount={wishlistCount}
      onCartClick={cartUiStore.open}
    />
  );
}
