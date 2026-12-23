import { Button } from "@/components/ui/button";
import type { CartSummary } from "@/lib/cart/types";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export interface CartSummaryPanelProps {
  summary: CartSummary;
  onCheckout: () => void;
  layout?: "drawer" | "page";
  className?: string;
}

export function CartSummaryPanel({
  summary,
  onCheckout,
  layout = "page",
  className,
}: CartSummaryPanelProps) {
  const hasOutOfStock = summary.lines.some((line) => line.status === "out_of_stock");

  return (
    <div
      className={cn(
        "space-y-4",
        layout === "page" && "rounded-lg border border-border bg-card p-6",
        className,
      )}
    >
      {layout === "page" && (
        <h2 className="font-heading text-lg font-semibold text-primary">Order summary</h2>
      )}

      <dl className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="font-bold text-foreground tabular-nums">
            {formatINR(summary.subtotalPaise)}
          </dd>
        </div>

        {summary.savingsPaise > 0 && (
          <div className="flex items-center justify-between text-success">
            <dt className="font-medium">You save</dt>
            <dd className="font-semibold tabular-nums">{formatINR(summary.savingsPaise)}</dd>
          </div>
        )}
      </dl>

      <p className="text-xs text-muted-foreground">
        Shipping and taxes are calculated at checkout.
      </p>

      <div className="space-y-2">
        <Button
          type="button"
          size="lg"
          disabled={!summary.canCheckout}
          onClick={onCheckout}
          className="w-full"
        >
          Checkout
        </Button>

        {hasOutOfStock && (
          <p className="text-xs text-destructive">
            Remove sold-out items to proceed to checkout.
          </p>
        )}
      </div>
    </div>
  );
}
