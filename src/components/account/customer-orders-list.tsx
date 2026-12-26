import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ORDER_STATUS_LABEL,
  type CustomerOrderSummary,
  type OrderStatus,
} from "@/lib/admin/orders";
import { formatINR } from "@/lib/money";

export interface CustomerOrdersListProps {
  orders: CustomerOrderSummary[];
}

const statusBadgeVariant: Record<OrderStatus, "new" | "eco" | "handmade" | "sale"> = {
  pending: "handmade",
  confirmed: "new",
  shipped: "new",
  delivered: "eco",
  cancelled: "sale",
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function CustomerOrdersList({ orders }: CustomerOrdersListProps) {
  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-heading text-lg font-semibold text-primary">Your orders</h2>

      {orders.length === 0 ? (
        <p className="text-sm text-muted-foreground">You haven&apos;t placed any orders yet.</p>
      ) : (
        <ul aria-label="Your orders" className="space-y-3">
          {orders.map((order) => (
            <li
              key={order.id}
              className="space-y-2 rounded-md border border-border bg-background p-4 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-primary">{order.orderNumber}</span>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={statusBadgeVariant[order.status]}>
                    {ORDER_STATUS_LABEL[order.status]}
                  </Badge>
                  <Badge variant={order.paymentStatus === "paid" ? "eco" : "handmade"}>
                    {order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                  </Badge>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Placed on {formatDate(order.createdAt)}
              </p>

              {order.items.length > 0 && (
                <ul className="space-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span className="min-w-0 break-words">
                        {item.productName} ({item.variantLabel}) × {item.quantity}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {formatINR(item.lineTotalPaise)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center justify-between border-t border-border pt-2 text-sm font-semibold text-foreground">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(order.totalPaise)}</span>
              </div>

              {order.invoice && !order.invoice.gstBlocked && (
                <div className="pt-1">
                  <Button asChild variant="outline" className="w-full">
                    <a href={`/api/invoices/${order.id}`} download>
                      <Download className="size-4" aria-hidden="true" />
                      <span>Download invoice ({order.invoice.invoiceNumber})</span>
                    </a>
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
