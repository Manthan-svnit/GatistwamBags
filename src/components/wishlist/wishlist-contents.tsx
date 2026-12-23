"use client";

import * as React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-grid";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import type { Product } from "@/lib/catalog";
import { resolveWishlistAction } from "@/lib/wishlist/actions";
import { useWishlistIds } from "@/lib/wishlist/hooks";
import { clear, replace } from "@/lib/wishlist/store";

export function WishlistContents() {
  const ids = useWishlistIds();
  const [resolvedProducts, setResolvedProducts] = React.useState<Product[]>([]);
  const [resolvedKey, setResolvedKey] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [reloadTick, setReloadTick] = React.useState(0);
  const [clearDialogOpen, setClearDialogOpen] = React.useState(false);

  const requestCounterRef = React.useRef(0);
  const isEmpty = ids.length === 0;
  const idsKey = React.useMemo(() => JSON.stringify(ids), [ids]);
  const currentKey = `${idsKey}#${reloadTick}`;

  const retry = React.useCallback(() => {
    setError(null);
    setReloadTick((current) => current + 1);
  }, []);

  React.useEffect(() => {
    if (isEmpty) {
      requestCounterRef.current += 1;
      return;
    }

    const requestId = ++requestCounterRef.current;

    React.startTransition(async () => {
      try {
        const result = await resolveWishlistAction(ids);
        if (requestId !== requestCounterRef.current) {
          return;
        }

        if (!result.ok) {
          setError("Could not load your wishlist. Please try again.");
          setResolvedKey(currentKey);
          return;
        }

        setResolvedProducts(result.products);
        setError(null);
        setResolvedKey(currentKey);

        const foundIds = new Set(result.products.map((product) => product.id));
        const validIds = ids.filter((id) => foundIds.has(id));
        if (validIds.length !== ids.length) {
          replace(validIds);
          toast.info("Some saved items are no longer available and were removed.");
        }
      } catch {
        if (requestId !== requestCounterRef.current) {
          return;
        }
        setError("Could not load your wishlist. Please try again.");
        setResolvedKey(currentKey);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEmpty, currentKey]);

  const orderedProducts = React.useMemo(() => {
    const byId = new Map(resolvedProducts.map((product) => [product.id, product]));
    return ids
      .map((id) => byId.get(id))
      .filter((product): product is Product => product !== undefined);
  }, [ids, resolvedProducts]);

  if (isEmpty) {
    return (
      <EmptyState
        icon={<Heart className="size-6" />}
        title="Your wishlist is empty"
        description="Tap the heart on any bag to save it here."
        action={
          <Button asChild>
            <Link href="/collections/all">Start shopping</Link>
          </Button>
        }
      />
    );
  }

  const isLoading = resolvedKey !== currentKey;
  const activeError = resolvedKey === currentKey ? error : null;

  if (isLoading && orderedProducts.length === 0) {
    return <ProductGridSkeleton count={Math.min(ids.length, 4)} density="listing" />;
  }

  if (activeError && orderedProducts.length === 0) {
    return (
      <div
        role="alert"
        className="space-y-3 rounded-lg border border-destructive/40 bg-card p-6 text-center"
      >
        <p className="text-sm font-medium text-destructive">{activeError}</p>
        <Button type="button" variant="outline" onClick={retry}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <p className="text-sm font-medium text-muted-foreground">
          {ids.length} saved {ids.length === 1 ? "item" : "items"}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => setClearDialogOpen(true)}>
          Clear all
        </Button>
      </div>

      {activeError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-md border border-destructive/40 p-3 text-xs text-destructive"
        >
          <span>{activeError}</span>
          <Button type="button" variant="outline" size="sm" onClick={retry}>
            Retry
          </Button>
        </div>
      )}

      <ProductGrid products={orderedProducts} density="listing" aria-label="Saved wishlist items" />

      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="pr-10">
            <DialogTitle>Remove all saved items?</DialogTitle>
            <DialogDescription>
              This will clear your wishlist on this device.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setClearDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                clear();
                setClearDialogOpen(false);
              }}
            >
              Remove all
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
