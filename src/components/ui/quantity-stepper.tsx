"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  className?: string;
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  disabled = false,
  className,
}: QuantityStepperProps) {
  const clamp = (next: number) => {
    const lowerBounded = Math.max(min, next);
    return max === undefined ? lowerBounded : Math.min(max, lowerBounded);
  };

  const atMin = value <= min;
  const atMax = max !== undefined && value >= max;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md border border-input bg-background",
        className,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Decrease quantity"
        disabled={disabled || atMin}
        onClick={() => onChange(clamp(value - 1))}
      >
        <Minus className="size-4" aria-hidden="true" />
      </Button>
      <span
        aria-live="polite"
        className="min-w-10 text-center text-sm font-semibold text-foreground tabular-nums"
      >
        {value}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Increase quantity"
        disabled={disabled || atMax}
        onClick={() => onChange(clamp(value + 1))}
      >
        <Plus className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
