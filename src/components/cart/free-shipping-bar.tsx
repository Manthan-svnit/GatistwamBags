import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export interface FreeShippingBarProps {
  subtotalPaise: number;
  thresholdPaise: number;
  className?: string;
}

export function FreeShippingBar({
  subtotalPaise,
  thresholdPaise,
  className,
}: FreeShippingBarProps) {
  if (subtotalPaise <= 0 || thresholdPaise <= 0) {
    return null;
  }

  const remaining = Math.max(0, thresholdPaise - subtotalPaise);
  const clampedValue = Math.min(subtotalPaise, thresholdPaise);
  const percent = Math.min(100, Math.round((clampedValue / thresholdPaise) * 100));
  const unlocked = remaining === 0;

  return (
    <div className={cn("space-y-2 rounded-lg border border-card-border bg-card-tint p-3", className)}>
      <p className="text-sm font-medium text-foreground">
        {unlocked
          ? "You have unlocked free shipping"
          : `Add ${formatINR(remaining)} more for free shipping`}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={thresholdPaise}
        aria-valuenow={clampedValue}
        aria-label="Free shipping progress"
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-brand transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
