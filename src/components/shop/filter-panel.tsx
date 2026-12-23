"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  buildListingHref,
  countActiveFilters,
  type FilterOptions,
  type ListingState,
  type ProductSort,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface FilterPanelProps {
  basePath: string;
  state: ListingState;
  options: FilterOptions;
  autoApply: boolean;
  defaultSort?: ProductSort;
  onApplied?: () => void;
  className?: string;
}

const PRICE_PRESETS = [
  { id: "under-500", label: "Under ₹500", min: undefined, max: 500 },
  { id: "500-1000", label: "₹500 – ₹1,000", min: 500, max: 1000 },
  { id: "over-1000", label: "Over ₹1,000", min: 1000, max: undefined },
] as const;

function parseDraftNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  return Math.min(1_000_000, Math.max(0, parsed));
}

export function FilterPanel({
  basePath,
  state,
  options,
  autoApply,
  defaultSort = "featured",
  onApplied,
  className,
}: FilterPanelProps) {
  const router = useRouter();
  const idPrefix = React.useId();

  const [draftMin, setDraftMin] = React.useState(
    state.minRupees !== undefined ? String(state.minRupees) : "",
  );
  const [draftMax, setDraftMax] = React.useState(
    state.maxRupees !== undefined ? String(state.maxRupees) : "",
  );
  const [draftMaterial, setDraftMaterial] = React.useState(state.material ?? "");
  const [draftInStock, setDraftInStock] = React.useState(state.inStockOnly);

  // Reset draft whenever the incoming URL state prop changes.
  const stateKey = JSON.stringify([
    state.minRupees ?? null,
    state.maxRupees ?? null,
    state.material ?? null,
    state.inStockOnly,
  ]);
  const [prevStateKey, setPrevStateKey] = React.useState(stateKey);

  if (stateKey !== prevStateKey) {
    setPrevStateKey(stateKey);
    setDraftMin(state.minRupees !== undefined ? String(state.minRupees) : "");
    setDraftMax(state.maxRupees !== undefined ? String(state.maxRupees) : "");
    setDraftMaterial(state.material ?? "");
    setDraftInStock(state.inStockOnly);
  }

  const pushState = (next: {
    minRupees?: number;
    maxRupees?: number;
    material?: string;
    inStockOnly: boolean;
  }) => {
    let minRupees = next.minRupees;
    let maxRupees = next.maxRupees;

    if (minRupees !== undefined && maxRupees !== undefined && minRupees > maxRupees) {
      const temp = minRupees;
      minRupees = maxRupees;
      maxRupees = temp;
    }

    const updated: ListingState = {
      sort: state.sort,
      ...(state.q ? { q: state.q } : {}),
      ...(minRupees !== undefined ? { minRupees } : {}),
      ...(maxRupees !== undefined ? { maxRupees } : {}),
      ...(next.material ? { material: next.material } : {}),
      inStockOnly: next.inStockOnly,
      page: 1,
    };

    const href = buildListingHref(basePath, updated, undefined, undefined, { defaultSort });
    React.startTransition(() => {
      router.push(href, { scroll: false });
    });
    onApplied?.();
  };

  const applyDraft = () => {
    pushState({
      minRupees: parseDraftNumber(draftMin),
      maxRupees: parseDraftNumber(draftMax),
      material: draftMaterial || undefined,
      inStockOnly: draftInStock,
    });
  };

  const clearAll = () => {
    setDraftMin("");
    setDraftMax("");
    setDraftMaterial("");
    setDraftInStock(false);
    pushState({
      minRupees: undefined,
      maxRupees: undefined,
      material: undefined,
      inStockOnly: false,
    });
  };

  const handlePresetClick = (min?: number, max?: number) => {
    const nextMinStr = min !== undefined ? String(min) : "";
    const nextMaxStr = max !== undefined ? String(max) : "";
    const isSame = draftMin === nextMinStr && draftMax === nextMaxStr;

    const finalMin = isSame ? undefined : min;
    const finalMax = isSame ? undefined : max;

    setDraftMin(finalMin !== undefined ? String(finalMin) : "");
    setDraftMax(finalMax !== undefined ? String(finalMax) : "");

    if (autoApply) {
      pushState({
        minRupees: finalMin,
        maxRupees: finalMax,
        material: draftMaterial || undefined,
        inStockOnly: draftInStock,
      });
    }
  };

  const handleMaterialChange = (value: string) => {
    const nextMaterial = value === "__all__" ? "" : value;
    setDraftMaterial(nextMaterial);

    if (autoApply) {
      pushState({
        minRupees: parseDraftNumber(draftMin),
        maxRupees: parseDraftNumber(draftMax),
        material: nextMaterial || undefined,
        inStockOnly: draftInStock,
      });
    }
  };

  const handleInStockChange = (checked: boolean) => {
    setDraftInStock(checked);

    if (autoApply) {
      pushState({
        minRupees: parseDraftNumber(draftMin),
        maxRupees: parseDraftNumber(draftMax),
        material: draftMaterial || undefined,
        inStockOnly: checked,
      });
    }
  };

  const handlePriceKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && autoApply) {
      event.preventDefault();
      applyDraft();
    }
  };

  const hasActiveFilters = countActiveFilters(state) > 0;

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {/* Price */}
      <fieldset className="space-y-3">
        <legend className="font-heading text-sm font-semibold text-primary">Price</legend>
        <div className="flex flex-wrap gap-2">
          {PRICE_PRESETS.map((preset) => {
            const selected =
              draftMin === (preset.min !== undefined ? String(preset.min) : "") &&
              draftMax === (preset.max !== undefined ? String(preset.max) : "");

            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                onClick={() => handlePresetClick(preset.min, preset.max)}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-md border px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background text-foreground hover:bg-accent",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <Label htmlFor={`${idPrefix}-min`}>Min ₹</Label>
            <Input
              id={`${idPrefix}-min`}
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={draftMin}
              onChange={(event) => setDraftMin(event.target.value.replace(/[^\d]/g, ""))}
              onBlur={() => autoApply && applyDraft()}
              onKeyDown={handlePriceKeyDown}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${idPrefix}-max`}>Max ₹</Label>
            <Input
              id={`${idPrefix}-max`}
              type="text"
              inputMode="numeric"
              placeholder="1500"
              value={draftMax}
              onChange={(event) => setDraftMax(event.target.value.replace(/[^\d]/g, ""))}
              onBlur={() => autoApply && applyDraft()}
              onKeyDown={handlePriceKeyDown}
            />
          </div>
        </div>
      </fieldset>

      {/* Material */}
      {options.materials.length > 0 && (
        <fieldset className="space-y-3 border-t border-border pt-5">
          <legend className="font-heading text-sm font-semibold text-primary">Material</legend>
          <RadioGroup value={draftMaterial || "__all__"} onValueChange={handleMaterialChange}>
            <div className="flex items-center gap-3">
              <RadioGroupItem value="__all__" id={`${idPrefix}-mat-all`} />
              <Label htmlFor={`${idPrefix}-mat-all`} className="cursor-pointer font-normal">
                All materials
              </Label>
            </div>
            {options.materials.map((item) => {
              const itemId = `${idPrefix}-mat-${item.value.toLowerCase()}`;
              return (
                <div key={item.value} className="flex items-center gap-3">
                  <RadioGroupItem value={item.value} id={itemId} />
                  <Label
                    htmlFor={itemId}
                    className="flex flex-1 cursor-pointer items-center justify-between font-normal"
                  >
                    <span>{item.value}</span>
                    <span className="text-xs text-muted-foreground">({item.count})</span>
                  </Label>
                </div>
              );
            })}
          </RadioGroup>
        </fieldset>
      )}

      {/* Availability */}
      <fieldset className="space-y-3 border-t border-border pt-5">
        <legend className="font-heading text-sm font-semibold text-primary">Availability</legend>
        <div className="flex items-center gap-3">
          <Checkbox
            id={`${idPrefix}-instock`}
            checked={draftInStock}
            onCheckedChange={(checked) => handleInStockChange(checked === true)}
          />
          <Label htmlFor={`${idPrefix}-instock`} className="cursor-pointer font-normal">
            In stock only
          </Label>
        </div>
      </fieldset>

      {/* Actions */}
      <div className="flex flex-col gap-2 border-t border-border pt-5">
        {!autoApply && (
          <>
            <Button type="button" onClick={applyDraft} className="w-full">
              Apply filters
            </Button>
            <Button type="button" variant="ghost" onClick={clearAll} className="w-full">
              Clear all
            </Button>
          </>
        )}
        {autoApply && hasActiveFilters && (
          <Button type="button" variant="ghost" onClick={clearAll} className="w-full">
            Clear all
          </Button>
        )}
      </div>
    </div>
  );
}
