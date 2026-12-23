"use client";

import * as React from "react";
import { toast } from "sonner";
import { resolveCartAction } from "./actions";
import {
  getItems,
  getServerSnapshot,
  replaceItems,
  setQuantity,
  subscribe,
} from "./store";
import { EMPTY_CART_SUMMARY, type CartItem, type CartSummary } from "./types";
import { cartUiStore } from "./ui-store";

export function useCartItems(): CartItem[] {
  return React.useSyncExternalStore(subscribe, getItems, getServerSnapshot);
}

export function useCartCount(): number {
  const items = useCartItems();
  return React.useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );
}

export function useCartDrawerOpen(): boolean {
  return React.useSyncExternalStore(
    cartUiStore.subscribe,
    cartUiStore.getSnapshot,
    cartUiStore.getServerSnapshot,
  );
}

export interface UseCartSummaryResult {
  summary: CartSummary;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useCartSummary(): UseCartSummaryResult {
  const items = useCartItems();
  const [summary, setSummary] = React.useState<CartSummary>(EMPTY_CART_SUMMARY);
  const [resolvedKey, setResolvedKey] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);
  const [reloadTick, setReloadTick] = React.useState(0);

  const requestCounterRef = React.useRef(0);

  const isEmpty = items.length === 0;
  const itemsKey = React.useMemo(() => JSON.stringify(items), [items]);
  const currentKey = `${itemsKey}#${reloadTick}`;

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
        const result = await resolveCartAction(items);
        if (requestId !== requestCounterRef.current) {
          return;
        }

        if (!result.ok) {
          setError("Could not load your cart. Please try again.");
          setResolvedKey(currentKey);
          return;
        }

        const resolved = result.summary;
        setSummary(resolved);
        setError(null);
        setResolvedKey(currentKey);

        if (resolved.removed.length > 0) {
          const removedSet = new Set(
            resolved.removed.map((entry) => `${entry.productId}::${entry.variantId}`),
          );
          const remaining = items.filter(
            (item) => !removedSet.has(`${item.productId}::${item.variantId}`),
          );
          replaceItems(remaining);
          toast.info("Some items are no longer available and were removed from your cart.");
        }

        const adjustedLines = resolved.lines.filter((line) => line.quantityAdjusted);
        if (adjustedLines.length > 0) {
          for (const line of adjustedLines) {
            setQuantity(line.productId, line.variantId, line.quantity);
          }
          toast.info("We adjusted a quantity to match available stock.");
        }
      } catch {
        if (requestId !== requestCounterRef.current) {
          return;
        }
        setError("Could not load your cart. Please try again.");
        setResolvedKey(currentKey);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEmpty, currentKey]);

  if (isEmpty) {
    return {
      summary: EMPTY_CART_SUMMARY,
      isLoading: false,
      error: null,
      retry,
    };
  }

  return {
    summary,
    isLoading: resolvedKey !== currentKey,
    error: resolvedKey === currentKey ? error : null,
    retry,
  };
}
