"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface QuickAddButtonProps {
  productId: string;
  variantId: string;
  className?: string;
}

export function QuickAddButton({ productId, variantId, className }: QuickAddButtonProps) {
  // TODO(2.6): wire up real cart store with productId and variantId.
  const handleClick = () => {
    void productId;
    void variantId;
    toast.info("Cart arrives in Step 2.6");
  };

  return (
    <Button type="button" variant="default" onClick={handleClick} className={cn("w-full", className)}>
      Add to cart
    </Button>
  );
}
