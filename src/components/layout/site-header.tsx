"use client";

import { Header } from "@/components/layout/header";
import { useCartCount } from "@/lib/cart/hooks";
import { cartUiStore } from "@/lib/cart/ui-store";

export function SiteHeader() {
  const cartCount = useCartCount();

  // wishlistCount stays 0 until Step 2.7 adds the wishlist store.
  return <Header cartCount={cartCount} wishlistCount={0} onCartClick={cartUiStore.open} />;
}
