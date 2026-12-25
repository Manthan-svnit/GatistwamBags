import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import type { ResolvedCartLine } from "@/lib/cart/types";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export interface CartLineProps {
  line: ResolvedCartLine;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
  compact?: boolean;
  onNavigate?: () => void;
}

export function CartLine({
  line,
  onQuantityChange,
  onRemove,
  compact = false,
  onNavigate,
}: CartLineProps) {
  const isOutOfStock = line.status === "out_of_stock";
  const productHref = `/products/${line.slug}`;
  const lineTotal = line.unitPricePaise * line.quantity;
  const imageSrc = line.image.src.trim() || "/placeholders/bag-1.svg";

  return (
    <div className="flex gap-3 py-4 sm:gap-4">
      <Link
        href={productHref}
        onClick={onNavigate}
        className={cn(
          "relative shrink-0 overflow-hidden rounded-md bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          compact ? "size-[72px]" : "size-24",
        )}
      >
        <Image
          src={imageSrc}
          alt={line.image.alt}
          fill
          sizes={compact ? "72px" : "96px"}
          unoptimized={imageSrc.endsWith(".svg")}
          className={cn("object-cover", isOutOfStock && "opacity-50")}
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <Link
              href={productHref}
              onClick={onNavigate}
              className="line-clamp-2 font-heading text-sm font-semibold text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-base"
            >
              {line.name}
            </Link>
            <p className="text-xs text-muted-foreground">{line.variantLabel}</p>
            <Price amountInPaise={line.unitPricePaise} mrpInPaise={line.mrpPaise} size="sm" />
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${line.name} from cart`}
            onClick={onRemove}
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </div>

        {isOutOfStock && (
          <p className="text-xs font-medium text-destructive">Sold out. Remove it to continue.</p>
        )}

        {line.quantityAdjusted && !isOutOfStock && (
          <p className="text-xs text-muted-foreground">Quantity adjusted to available stock.</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <QuantityStepper
            value={line.quantity}
            onChange={onQuantityChange}
            min={1}
            max={Math.max(1, line.maxQuantity)}
            disabled={isOutOfStock}
          />
          <p className="text-sm font-bold text-foreground tabular-nums">{formatINR(lineTotal)}</p>
        </div>
      </div>
    </div>
  );
}
