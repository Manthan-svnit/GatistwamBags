"use client";

import * as React from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartItems, useCartSummary } from "@/lib/cart/hooks";
import { removeItem, setQuantity } from "@/lib/cart/store";
import { CartLine } from "./cart-line";
import { CartSummaryPanel } from "./cart-summary-panel";
import { FreeShippingBar } from "./free-shipping-bar";

export interface CartContentsProps {
  layout: "drawer" | "page";
  onNavigate?: () => void;
  className?: string;
}

export function CartContents({ layout, onNavigate, className }: CartContentsProps) {
  const items = useCartItems();
  const { summary, isLoading, error, retry } = useCartSummary();
  const [announcement, setAnnouncement] = React.useState("");

  // TODO(phase4): wire up real checkout flow.
  const handleCheckout = () => {
    toast.info("Checkout arrives in Phase 4");
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-6" />}
        title="Your cart is empty"
        description="Browse our handmade bags and add your favourites."
        action={
          <Button asChild>
            <Link href="/collections/all" onClick={onNavigate}>
              Start shopping
            </Link>
          </Button>
        }
      />
    );
  }

  if (isLoading && summary.lines.length === 0) {
    return (
      <div aria-hidden="true" className="space-y-4 py-4">
        <Skeleton className="h-12 w-full rounded-lg" />
        <div className="flex gap-4">
          <Skeleton className={layout === "drawer" ? "size-[72px]" : "size-24"} />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <div className="flex gap-4">
          <Skeleton className={layout === "drawer" ? "size-[72px]" : "size-24"} />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </div>
    );
  }

  if (error && summary.lines.length === 0) {
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 bg-card p-6 text-center">
        <p className="text-sm font-medium text-destructive">{error}</p>
        <Button type="button" variant="outline" onClick={retry}>
          Retry
        </Button>
      </div>
    );
  }

  const linesContent = (
    <div className="space-y-4">
      <FreeShippingBar
        subtotalPaise={summary.subtotalPaise}
        thresholdPaise={summary.freeShippingThresholdPaise}
      />

      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-md border border-destructive/40 p-3 text-xs text-destructive">
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={retry}>
            Retry
          </Button>
        </div>
      )}

      <ul aria-label="Cart items" className="divide-y divide-border">
        {summary.lines.map((line) => (
          <li key={`${line.productId}-${line.variantId}`}>
            <CartLine
              line={line}
              compact={layout === "drawer"}
              onNavigate={onNavigate}
              onQuantityChange={(nextQty) => {
                setQuantity(line.productId, line.variantId, nextQty);
                setAnnouncement(`Quantity updated to ${nextQty}`);
              }}
              onRemove={() => {
                removeItem(line.productId, line.variantId);
                setAnnouncement("Item removed");
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className={className}>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {layout === "page" ? (
        <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-10">
          <div>{linesContent}</div>
          <aside className="mt-8 self-start lg:sticky lg:top-24 lg:mt-0">
            <CartSummaryPanel summary={summary} onCheckout={handleCheckout} layout="page" />
          </aside>
        </div>
      ) : (
        <div className="space-y-6">
          {linesContent}
          <CartSummaryPanel summary={summary} onCheckout={handleCheckout} layout="drawer" />
        </div>
      )}
    </div>
  );
}
