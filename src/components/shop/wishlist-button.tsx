"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface WishlistButtonProps {
  productId: string;
  productName: string;
  className?: string;
}

export function WishlistButton({ productId, productName, className }: WishlistButtonProps) {
  // TODO(2.7): replace local state with the real wishlist store using productId.
  void productId;
  const [wishlisted, setWishlisted] = React.useState(false);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={wishlisted}
      aria-label={
        wishlisted ? `Remove ${productName} from wishlist` : `Add ${productName} to wishlist`
      }
      onClick={() => setWishlisted((current) => !current)}
      className={cn("rounded-full bg-card/90 shadow-sm hover:bg-card", className)}
    >
      <Heart
        aria-hidden="true"
        className={cn("size-4 transition-colors", wishlisted ? "fill-brand text-brand" : "text-primary")}
      />
    </Button>
  );
}
