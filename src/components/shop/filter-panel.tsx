"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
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

const MATERIAL_PREVIEW_LIMIT = 6;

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
  const [showAllMaterials, setShowAllMaterials] = React.useState(false);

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

  const activeCount = countActiveFilters(state);
  const hasMoreMaterials = options.materials.length > MATERIAL_PREVIEW_LIMIT;
  const visibleMaterials =
    hasMoreMaterials && !showAllMaterials
      ? options.materials.slice(0, MATERIAL_PREVIEW_LIMIT)
      : options.materials;

  const summaryClass =
    "flex min-h-11 cursor-pointer list-none items-center justify-between rounded-sm font-sans text-sm font-semibold tracking-wide text-primary uppercase focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:min-h-9 [&::-webkit-details-marker]:hidden";

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Sidebar header row */}
      <div className="flex min-h-9 items-center justify-between border-b border-border pb-2">
        <span className="font-sans text-sm font-semibold tracking-wide text-primary uppercase">
          Filters{activeCount > 0 ? ` (${activeCount})` : ""}
        </span>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="rounded-sm text-xs font-medium text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Price */}
      <details open className="group border-b border-border py-3">
        <summary className={summaryClass}>
          <span>Price</span>
          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-3 pt-2">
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
                    "inline-flex h-11 items-center rounded-full border px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none lg:h-8 lg:text-xs",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-card text-foreground hover:bg-accent",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <Label htmlFor={`${idPrefix}-min`} className="text-xs text-muted-foreground">
                Min ₹
              </Label>
              <Input
                id={`${idPrefix}-min`}
                type="text"
                inputMode="numeric"
                placeholder="Min"
                value={draftMin}
                onChange={(event) => setDraftMin(event.target.value.replace(/[^\d]/g, ""))}
                onBlur={() => autoApply && applyDraft()}
                onKeyDown={handlePriceKeyDown}
                className="h-11 text-base lg:h-9 lg:text-sm"
              />
            </div>
            <span className="pb-2.5 text-muted-foreground" aria-hidden="true">
              –
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <Label htmlFor={`${idPrefix}-max`} className="text-xs text-muted-foreground">
                Max ₹
              </Label>
              <Input
                id={`${idPrefix}-max`}
                type="text"
                inputMode="numeric"
                placeholder="Max"
                value={draftMax}
                onChange={(event) => setDraftMax(event.target.value.replace(/[^\d]/g, ""))}
                onBlur={() => autoApply && applyDraft()}
                onKeyDown={handlePriceKeyDown}
                className="h-11 text-base lg:h-9 lg:text-sm"
              />
            </div>
            {autoApply && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={applyDraft}
                className="h-11 shrink-0 px-3 lg:h-9"
              >
                Go
              </Button>
            )}
          </div>
        </div>
      </details>

      {/* Material */}
      {options.materials.length > 0 && (
        <details open className="group border-b border-border py-3">
          <summary className={summaryClass}>
            <span>Material</span>
            <ChevronDown
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="space-y-1 pt-2">
            <RadioGroup
              value={draftMaterial || "__all__"}
              onValueChange={handleMaterialChange}
              className="gap-0"
            >
              <div className="flex items-center gap-3 py-1.5">
                <RadioGroupItem value="__all__" id={`${idPrefix}-mat-all`} />
                <Label
                  htmlFor={`${idPrefix}-mat-all`}
                  className="cursor-pointer text-sm font-normal"
                >
                  All materials
                </Label>
              </div>
              {visibleMaterials.map((item) => {
                const itemId = `${idPrefix}-mat-${item.value.toLowerCase()}`;
                return (
                  <div key={item.value} className="flex items-center gap-3 py-1.5">
                    <RadioGroupItem value={item.value} id={itemId} />
                    <Label
                      htmlFor={itemId}
                      className="flex flex-1 cursor-pointer items-center justify-between text-sm font-normal"
                    >
                      <span>{item.value}</span>
                      <span className="text-xs text-muted-foreground">{item.count}</span>
                    </Label>
                  </div>
                );
              })}
            </RadioGroup>

            {hasMoreMaterials && (
              <button
                type="button"
                aria-expanded={showAllMaterials}
                onClick={() => setShowAllMaterials((current) => !current)}
                className="pt-1 text-xs font-medium text-primary underline-offset-4 hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {showAllMaterials ? "Show less" : "Show more"}
              </button>
            )}
          </div>
        </details>
      )}

      {/* Availability */}
      <details open className="group border-b border-border py-3">
        <summary className={summaryClass}>
          <span>Availability</span>
          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="pt-2">
          <div className="flex items-center gap-3 py-1.5">
            <Checkbox
              id={`${idPrefix}-instock`}
              checked={draftInStock}
              onCheckedChange={(checked) => handleInStockChange(checked === true)}
            />
            <Label htmlFor={`${idPrefix}-instock`} className="cursor-pointer text-sm font-normal">
              In stock only
            </Label>
          </div>
        </div>
      </details>

      {/* Mobile manual apply button */}
      {!autoApply && (
        <div className="pt-4">
          <Button type="button" onClick={applyDraft} className="w-full">
            Apply filters
          </Button>
        </div>
      )}
    </div>
  );
}
