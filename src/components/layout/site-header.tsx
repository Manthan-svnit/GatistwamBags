"use client";

import { Header } from "@/components/layout/header";
import type { NavItem } from "@/config/site";
import { useCartCount } from "@/lib/cart/hooks";
import { cartUiStore } from "@/lib/cart/ui-store";
import { useWishlistCount } from "@/lib/wishlist/hooks";

export interface SiteHeaderProps {
  navItems?: NavItem[];
}

export function SiteHeader({ navItems = [] }: SiteHeaderProps) {
  const cartCount = useCartCount();
  const wishlistCount = useWishlistCount();

  return (
    <Header
      navItems={navItems}
      cartCount={cartCount}
      wishlistCount={wishlistCount}
      onCartClick={cartUiStore.open}
    />
  );
}
