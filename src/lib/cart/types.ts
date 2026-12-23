import { z } from "zod";
import { freeShippingThresholdPaise } from "@/config/shop";

export const cartItemSchema = z.object({
  productId: z.string().min(1).max(64),
  variantId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(99),
});

export const CartItemsSchema = z.array(cartItemSchema).max(50);

export type CartItem = z.infer<typeof cartItemSchema>;

export interface ResolvedCartLine {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  variantLabel: string;
  image: { src: string; alt: string };
  unitPricePaise: number;
  mrpPaise?: number;
  quantity: number;
  maxQuantity: number;
  status: "ok" | "out_of_stock";
  quantityAdjusted: boolean;
}

export interface CartSummary {
  lines: ResolvedCartLine[];
  removed: Array<{ productId: string; variantId: string }>;
  itemCount: number;
  subtotalPaise: number;
  savingsPaise: number;
  freeShippingThresholdPaise: number;
  amountToFreeShippingPaise: number;
  qualifiesForFreeShipping: boolean;
  canCheckout: boolean;
}

export const EMPTY_CART_SUMMARY: CartSummary = {
  lines: [],
  removed: [],
  itemCount: 0,
  subtotalPaise: 0,
  savingsPaise: 0,
  freeShippingThresholdPaise,
  amountToFreeShippingPaise: freeShippingThresholdPaise,
  qualifiesForFreeShipping: false,
  canCheckout: false,
};
