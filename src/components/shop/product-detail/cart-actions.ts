"use client";

import { toast } from "sonner";

export interface CartActionArgs {
  productId: string;
  variantId: string;
  quantity: number;
}

// TODO(2.6): replace stub with real cart store action.
export function addToCartStub(args: CartActionArgs): void {
  void args;
  toast.info("Cart arrives in Step 2.6");
}

// TODO(2.6): replace stub with real cart store + checkout redirect.
export function buyNowStub(args: CartActionArgs): void {
  void args;
  toast.info("Cart arrives in Step 2.6");
}
