"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, MessageCircle, XCircle } from "lucide-react";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import type { Product } from "@/lib/catalog";
import {
  findVariant,
  getDefaultSelection,
  selectOption,
  type OptionKey,
  type Selection,
} from "@/lib/catalog/variant-selection";
import { env } from "@/lib/env";
import { addToCart, buyNow } from "./cart-actions";
import { DeliveryChecker } from "./delivery-checker";
import { OptionPicker } from "./option-picker";

export interface BuyBoxProps {
  product: Product;
  siteUrl: string;
  whatsappNumber?: string;
}

export function BuyBox({
  product,
  siteUrl,
  whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER,
}: BuyBoxProps) {
  const router = useRouter();
  const [selection, setSelection] = React.useState<Selection>(() => getDefaultSelection(product));
  const [fallbackVariantId, setFallbackVariantId] = React.useState<string>(
    () => findVariant(product, getDefaultSelection(product))?.id ?? product.variants[0].id,
  );
  const [quantity, setQuantity] = React.useState(1);
  const [showStickyBar, setShowStickyBar] = React.useState(false);

  const primaryCtaRef = React.useRef<HTMLDivElement>(null);

  const selectedVariant =
    findVariant(product, selection) ??
    product.variants.find((variant) => variant.id === fallbackVariantId) ??
    product.variants[0];

  const inStock = selectedVariant.stock > 0;
  const maxQuantity = Math.max(1, Math.min(selectedVariant.stock, 10));

  const handleSelectOption = (key: OptionKey, value: string) => {
    const nextSelection = selectOption(product, selection, key, value);
    setSelection(nextSelection);
    const nextVariant = findVariant(product, nextSelection) ?? product.variants[0];
    setFallbackVariantId(nextVariant.id);

    const nextMax = Math.max(1, Math.min(nextVariant.stock, 10));
    setQuantity((current) => Math.min(Math.max(1, current), nextMax));
  };

  const handleSelectVariant = (variantId: string) => {
    setFallbackVariantId(variantId);
    const nextVariant = product.variants.find((variant) => variant.id === variantId);
    if (nextVariant) {
      const nextMax = Math.max(1, Math.min(nextVariant.stock, 10));
      setQuantity((current) => Math.min(Math.max(1, current), nextMax));
    }
  };

  React.useEffect(() => {
    const ctaEl = primaryCtaRef.current;
    if (!ctaEl || typeof IntersectionObserver === "undefined") {
      return;
    }

    const endEl = document.getElementById("pdp-end");
    let ctaVisible = true;
    let endVisible = false;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === ctaEl) {
          ctaVisible = entry.isIntersecting;
        } else if (endEl && entry.target === endEl) {
          endVisible = entry.isIntersecting;
        }
      }
      setShowStickyBar(!ctaVisible && !endVisible);
    });

    observer.observe(ctaEl);
    if (endEl) {
      observer.observe(endEl);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  React.useEffect(() => {
    if (showStickyBar) {
      document.documentElement.style.setProperty("--floating-offset", "88px");
    } else {
      document.documentElement.style.removeProperty("--floating-offset");
    }

    return () => {
      document.documentElement.style.removeProperty("--floating-offset");
    };
  }, [showStickyBar]);

  const productUrl = `${siteUrl.replace(/\/+$/, "")}/products/${product.slug}`;
  const whatsappMessage = `Hi Gatistwam! I would like to know more about ${product.name}: ${productUrl}`;
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`
    : null;

  const restockHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Hi Gatistwam! Please let me know when ${product.name} (${selectedVariant.sku}) is back in stock.`,
      )}`
    : null;

  return (
    <>
      <div className="space-y-5">
        {/* Price & SKU */}
        <div className="space-y-1">
          <Price
            amountInPaise={selectedVariant.pricePaise}
            mrpInPaise={selectedVariant.mrpPaise}
            size="lg"
            showTaxNote
          />
          <p className="text-xs text-muted-foreground">SKU: {selectedVariant.sku}</p>
        </div>

        {/* Stock status */}
        <div aria-live="polite" className="text-sm font-medium">
          {!inStock ? (
            <p className="inline-flex items-center gap-2 text-destructive">
              <XCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>Out of stock</span>
            </p>
          ) : selectedVariant.stock <= 5 ? (
            <p className="inline-flex items-center gap-2 text-foreground">
              <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden="true" />
              <span>Only {selectedVariant.stock} left</span>
            </p>
          ) : (
            <p className="inline-flex items-center gap-2 text-success">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>In stock</span>
            </p>
          )}
        </div>

        {/* Option picker */}
        <OptionPicker
          product={product}
          selection={selection}
          selectedVariantId={selectedVariant.id}
          onSelect={handleSelectOption}
          onSelectVariant={handleSelectVariant}
        />

        {/* Quantity stepper */}
        {inStock && (
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-foreground">Quantity</span>
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              min={1}
              max={maxQuantity}
            />
          </div>
        )}

        {/* Primary CTA actions */}
        <div ref={primaryCtaRef} className="space-y-3">
          {inStock ? (
            <>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  onClick={() =>
                    addToCart({
                      productId: product.id,
                      variantId: selectedVariant.id,
                      quantity,
                    })
                  }
                >
                  Add to cart
                </Button>
                <WishlistButton productId={product.id} productName={product.name} />
              </div>
              <Button
                type="button"
                variant="buy"
                size="lg"
                className="w-full"
                onClick={() =>
                  buyNow(
                    {
                      productId: product.id,
                      variantId: selectedVariant.id,
                      quantity,
                    },
                    (href) => router.push(href),
                  )
                }
              >
                Buy now
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <Button type="button" variant="outline" size="lg" disabled className="flex-1">
                  Sold out
                </Button>
                <WishlistButton productId={product.id} productName={product.name} />
              </div>
              {restockHref && (
                <a
                  href={restockHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline underline-offset-4 hover:text-brand focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>Ask about restocking on WhatsApp</span>
                </a>
              )}
            </>
          )}
        </div>

        {/* Delivery estimator */}
        <DeliveryChecker />

        {/* WhatsApp inquiry link */}
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-primary underline-offset-4 transition-colors hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <MessageCircle className="size-4 text-whatsapp" aria-hidden="true" />
            <span>Ask about this product on WhatsApp</span>
          </a>
        )}
      </div>

      {/* Mobile sticky buy bar */}
      {showStickyBar && (
        <div
          data-testid="sticky-buy-bar"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur motion-safe:animate-in motion-safe:slide-in-from-bottom md:hidden"
        >
          <div className="flex items-center justify-between gap-4">
            <Price
              amountInPaise={selectedVariant.pricePaise}
              mrpInPaise={selectedVariant.mrpPaise}
              size="sm"
            />
            {inStock ? (
              <Button
                type="button"
                size="default"
                className="shrink-0 px-6"
                onClick={() =>
                  addToCart({
                    productId: product.id,
                    variantId: selectedVariant.id,
                    quantity,
                  })
                }
              >
                Add to cart
              </Button>
            ) : (
              <Button type="button" variant="outline" size="default" disabled className="shrink-0">
                Sold out
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
