"use client";

import { Button } from "@/components/ui/button";
import { addToCart } from "@/components/shop/product-detail/cart-actions";
import { cn } from "@/lib/utils";

export interface QuickAddButtonProps {
  productId: string;
  variantId: string;
  className?: string;
}

export function QuickAddButton({ productId, variantId, className }: QuickAddButtonProps) {
  const handleClick = () => {
    addToCart({ productId, variantId, quantity: 1 });
  };

  return (
    <Button type="button" variant="default" onClick={handleClick} className={cn("w-full", className)}>
      Add to cart
    </Button>
  );
}
