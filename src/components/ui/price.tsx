import { discountPercent, formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

const priceSizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-2xl",
} as const;

export interface PriceProps {
  amountInPaise: number;
  mrpInPaise?: number | null;
  size?: keyof typeof priceSizeClasses;
  showTaxNote?: boolean;
  showDiscountPill?: boolean;
  prefix?: string;
  className?: string;
}

export function Price({
  amountInPaise,
  mrpInPaise,
  size = "md",
  showTaxNote = false,
  showDiscountPill = true,
  prefix,
  className,
}: PriceProps) {
  const discount = discountPercent(amountInPaise, mrpInPaise);

  return (
    <div className={cn("inline-flex flex-col gap-0.5", className)}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className={cn("font-bold text-foreground", priceSizeClasses[size])}>
          {prefix && (
            <span className="mr-1 text-xs font-normal text-muted-foreground">{prefix}</span>
          )}
          {formatINR(amountInPaise)}
        </span>
        {discount > 0 && mrpInPaise != null && (
          <>
            <span className="text-sm text-muted-foreground line-through">
              <span className="sr-only">Original price </span>
              {formatINR(mrpInPaise)}
            </span>
            {showDiscountPill && (
              <span className="rounded-sm bg-destructive px-1.5 py-0.5 text-xs font-semibold text-white">
                -{discount}%
              </span>
            )}
          </>
        )}
      </div>
      {showTaxNote && <p className="text-xs text-muted-foreground">Inclusive of all taxes</p>}
    </div>
  );
}
