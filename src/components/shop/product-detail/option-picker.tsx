"use client";

import * as React from "react";
import type { Product } from "@/lib/catalog";
import {
  getOptionGroups,
  isOptionAvailable,
  type OptionKey,
  type Selection,
} from "@/lib/catalog/variant-selection";
import { cn } from "@/lib/utils";

export interface OptionPickerProps {
  product: Product;
  selection: Selection;
  selectedVariantId: string;
  onSelect: (key: OptionKey, value: string) => void;
  onSelectVariant?: (variantId: string) => void;
  className?: string;
}

export function OptionPicker({
  product,
  selection,
  selectedVariantId,
  onSelect,
  onSelectVariant,
  className,
}: OptionPickerProps) {
  const idPrefix = React.useId();

  if (product.variants.length <= 1) {
    return null;
  }

  const groups = getOptionGroups(product);

  // Fallback when variants have no structured color/size options.
  if (groups.length === 0) {
    const selectedVariant =
      product.variants.find((variant) => variant.id === selectedVariantId) ?? product.variants[0];

    return (
      <fieldset className={cn("space-y-2.5", className)}>
        <legend className="text-sm font-medium text-foreground">
          Option: <span className="font-semibold text-primary">{selectedVariant.label}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((variant) => {
            const checked = variant.id === selectedVariant.id;
            const unavailable = variant.stock <= 0;
            const inputId = `${idPrefix}-variant-${variant.id}`;

            return (
              <div key={variant.id} className="relative">
                <input
                  id={inputId}
                  type="radio"
                  name={`${idPrefix}-option`}
                  value={variant.id}
                  checked={checked}
                  disabled={unavailable}
                  onChange={() => onSelectVariant?.(variant.id)}
                  className="peer sr-only"
                />
                <label
                  htmlFor={inputId}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2",
                    checked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background text-foreground hover:bg-accent",
                    unavailable &&
                      "cursor-not-allowed text-muted-foreground line-through opacity-70 hover:bg-background",
                  )}
                >
                  <span>{variant.label}</span>
                  {unavailable && <span className="sr-only"> (sold out)</span>}
                </label>
              </div>
            );
          })}
        </div>
      </fieldset>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {groups.map((group) => {
        const selectedValue = selection[group.key] ?? "";
        return (
          <fieldset key={group.key} className="space-y-2.5">
            <legend className="text-sm font-medium text-foreground">
              {group.label}:{" "}
              <span className="font-semibold text-primary">{selectedValue || "Select"}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {group.values.map((value) => {
                const checked = selectedValue === value;
                const available = isOptionAvailable(product, selection, group.key, value);
                const inputId = `${idPrefix}-${group.key}-${value.toLowerCase().replace(/\s+/g, "-")}`;

                return (
                  <div key={value} className="relative">
                    <input
                      id={inputId}
                      type="radio"
                      name={`${idPrefix}-${group.key}`}
                      value={value}
                      checked={checked}
                      disabled={!available}
                      onChange={() => onSelect(group.key, value)}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={inputId}
                      className={cn(
                        "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2",
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-background text-foreground hover:bg-accent",
                        !available &&
                          "cursor-not-allowed text-muted-foreground line-through opacity-70 hover:bg-background",
                      )}
                    >
                      <span>{value}</span>
                      {!available && <span className="sr-only"> (sold out)</span>}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
