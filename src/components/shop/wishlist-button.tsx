"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useIsInWishlist } from "@/lib/wishlist/hooks";
import { add, toggle } from "@/lib/wishlist/store";
import { cn } from "@/lib/utils";

export interface WishlistButtonProps {
  productId: string;
  productName: string;
  className?: string;
}

export function WishlistButton({ productId, productName, className }: WishlistButtonProps) {
  const active = useIsInWishlist(productId);

  const handleClick = () => {
    const nowSaved = toggle(productId);
    if (nowSaved) {
      toast.success("Saved to your wishlist");
    } else {
      toast("Removed from your wishlist", {
        action: {
          label: "Undo",
          onClick: () => add(productId),
        },
      });
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={active}
      aria-label={active ? `Remove ${productName} from wishlist` : `Add ${productName} to wishlist`}
      onClick={handleClick}
      className={cn("rounded-full bg-card/90 shadow-sm hover:bg-card", className)}
    >
      <Heart
        aria-hidden="true"
        className={cn("size-4 transition-colors", active ? "fill-brand text-brand" : "text-primary")}
      />
    </Button>
  );
}
