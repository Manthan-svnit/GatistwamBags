import { addItem } from "@/lib/cart/store";
import { cartUiStore } from "@/lib/cart/ui-store";

export interface CartActionArgs {
  productId: string;
  variantId: string;
  quantity: number;
}

export function addToCart(args: CartActionArgs): void {
  addItem(args);
  cartUiStore.open();
}

export function buyNow(args: CartActionArgs, navigate: (href: string) => void): void {
  addItem(args);
  navigate("/cart");
}
