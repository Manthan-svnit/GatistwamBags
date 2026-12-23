"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCartCount, useCartDrawerOpen } from "@/lib/cart/hooks";
import { cartUiStore } from "@/lib/cart/ui-store";
import { CartContents } from "./cart-contents";

export function CartDrawer() {
  const isOpen = useCartDrawerOpen();
  const count = useCartCount();
  const pathname = usePathname();
  const prevPathnameRef = React.useRef(pathname);

  React.useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      cartUiStore.close();
    }
  }, [pathname]);

  const handleClose = () => cartUiStore.close();

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (open ? cartUiStore.open() : cartUiStore.close())}>
      <SheetContent side="right" className="flex w-[92vw] max-w-md flex-col gap-0 p-0">
        <SheetHeader className="border-b border-border pr-14">
          <SheetTitle>
            Your cart{count > 0 ? ` (${count})` : ""}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Review items in your shopping cart and proceed to checkout
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          <CartContents layout="drawer" onNavigate={handleClose} />
        </div>

        <SheetFooter className="border-t border-border bg-background p-4">
          <div className="flex flex-col gap-2">
            <Button asChild variant="outline" className="w-full">
              <Link href="/cart" onClick={handleClose}>
                View cart
              </Link>
            </Button>
            <Button type="button" variant="ghost" onClick={handleClose} className="w-full">
              Continue shopping
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
