"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  resendOrderInvoiceAction,
  setOrderPaymentStatusAction,
  transitionOrderStatusAction,
} from "@/lib/admin/order-actions";
import {
  buildOrderWhatsAppHref,
  getAllowedNextStatuses,
  ORDER_STATUS_LABEL,
  type AdminOrderDetail,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/admin/orders";
import { formatIndianPhone } from "@/lib/auth/profile";
import { formatINR } from "@/lib/money";

export interface OrderDetailManagerProps {
  order: AdminOrderDetail;
}

const statusBadgeVariant: Record<OrderStatus, "new" | "eco" | "handmade" | "sale"> = {
  pending: "handmade",
  confirmed: "new",
  shipped: "new",
  delivered: "eco",
  cancelled: "sale",
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function OrderDetailManager({ order }: OrderDetailManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pendingTarget, setPendingTarget] = React.useState<OrderStatus | null>(null);

  const allowedNext = getAllowedNextStatuses(order.status);

  const executeStatusChange = (nextStatus: OrderStatus) => {
    setError(null);
    startTransition(async () => {
      const result = await transitionOrderStatusAction(order.id, nextStatus, note);
      if (!result.ok) {
        setError(result.error ?? "Could not update order status.");
        toast.error(result.error ?? "Could not update order status.");
        setPendingTarget(null);
        return;
      }
      toast.success(result.message ?? "Order updated.");
      setNote("");
      setPendingTarget(null);
      router.refresh();
    });
  };

  const handlePaymentToggle = (nextPayment: PaymentStatus) => {
    setError(null);
    startTransition(async () => {
      const result = await setOrderPaymentStatusAction(order.id, nextPayment);
      if (!result.ok) {
        setError(result.error ?? "Could not update payment status.");
        toast.error(result.error ?? "Could not update payment status.");
        return;
      }
      toast.success(result.message ?? "Payment updated.");
      router.refresh();
    });
  };

  const handleResendInvoice = () => {
    setError(null);
    startTransition(async () => {
      const result = await resendOrderInvoiceAction(order.id);
      if (!result.ok) {
        setError(result.error ?? "Could not resend invoice.");
        toast.error(result.error ?? "Could not resend invoice.");
        return;
      }
      toast.success(result.message ?? "Invoice emailed.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
        >
          {error}
        </div>
      )}

      {/* Status & payment summary */}
      <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusBadgeVariant[order.status]}>
              {ORDER_STATUS_LABEL[order.status]}
            </Badge>
            <Badge variant={order.paymentStatus === "paid" ? "eco" : "handmade"}>
              Payment: {order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
            </Badge>
            {order.stockDeducted && !order.stockRestored && (
              <Badge variant="new">Stock deducted</Badge>
            )}
            {order.stockRestored && <Badge variant="handmade">Stock restored</Badge>}
          </div>

          <Button asChild variant="outline">
            <a
              href={buildOrderWhatsAppHref(order)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>Message on WhatsApp</span>
            </a>
          </Button>
        </div>

        {/* Separate payment toggle (admin only) */}
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <span className="mr-2 text-sm font-medium text-foreground">Payment status:</span>
          <Button
            type="button"
            variant={order.paymentStatus === "unpaid" ? "default" : "outline"}
            disabled={isPending || order.paymentStatus === "unpaid"}
            onClick={() => handlePaymentToggle("unpaid")}
          >
            Mark unpaid
          </Button>
          <Button
            type="button"
            variant={order.paymentStatus === "paid" ? "default" : "outline"}
            disabled={isPending || order.paymentStatus === "paid"}
            onClick={() => handlePaymentToggle("paid")}
          >
            Mark paid
          </Button>
        </div>

        {/* Invoice download & resend */}
        {(order.invoice ||
          order.status === "confirmed" ||
          order.status === "shipped" ||
          order.status === "delivered") && (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-foreground">Invoice:</span>
              {order.invoice && (
                <span className="font-mono text-xs font-semibold text-primary">
                  {order.invoice.invoiceNumber}
                </span>
              )}
              {order.invoice?.emailedAt && (
                <Badge variant="eco">Emailed</Badge>
              )}
              {order.invoice?.gstBlocked && (
                <Badge variant="sale">GST rules required</Badge>
              )}
            </div>

            {order.invoice?.gstBlocked ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                GSTIN is set in site settings. Configure HSN codes, GST rates, and CGST/SGST/IGST
                rules before sending or downloading tax invoices.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {order.invoice && (
                  <Button asChild variant="outline">
                    <a href={`/api/invoices/${order.id}`} download>
                      <Download className="size-4" aria-hidden="true" />
                      <span>Download PDF</span>
                    </a>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={handleResendInvoice}
                >
                  <Mail className="size-4" aria-hidden="true" />
                  <span>{order.invoice?.emailedAt ? "Resend invoice" : "Send invoice"}</span>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Valid order status transitions */}
        {allowedNext.length > 0 && (
          <div className="space-y-3 border-t border-border pt-4">
            <FormField label="Status note (optional)" htmlFor="order-status-note">
              {(props) => (
                <Input
                  {...props}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tracking ID or confirmation note..."
                />
              )}
            </FormField>
            <div className="flex flex-wrap gap-2">
              {allowedNext.map((nextStatus) => (
                <Button
                  key={nextStatus}
                  type="button"
                  variant={nextStatus === "cancelled" ? "destructive" : "default"}
                  disabled={isPending}
                  onClick={() => setPendingTarget(nextStatus)}
                >
                  Mark {ORDER_STATUS_LABEL[nextStatus]}
                </Button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Contact & address */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="space-y-2 rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold text-primary">Customer</h2>
          <p className="text-sm font-medium text-foreground">{order.contactName}</p>
          <p className="break-all text-sm text-muted-foreground">{order.contactEmail}</p>
          <p className="text-sm text-muted-foreground">{formatIndianPhone(order.contactPhone)}</p>
        </section>

        <section className="space-y-2 rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 className="font-heading text-lg font-semibold text-primary">Delivery address</h2>
          <p className="break-words text-sm text-foreground">
            {order.addressLine1}
            {order.addressLine2 ? `, ${order.addressLine2}` : ""}
          </p>
          <p className="text-sm text-foreground">
            {order.city}, {order.state} – {order.pinCode}
          </p>
        </section>
      </div>

      {/* Items snapshot */}
      <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6">
        <h2 className="font-heading text-lg font-semibold text-primary">Items</h2>
        <ul className="divide-y divide-border text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{item.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {item.variantLabel}
                  {item.sku ? ` · SKU ${item.sku}` : ""} · {formatINR(item.unitPricePaise)} ×{" "}
                  {item.quantity}
                </p>
              </div>
              <span className="shrink-0 font-semibold tabular-nums">
                {formatINR(item.lineTotalPaise)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="space-y-2 border-t border-border pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular-nums">{formatINR(order.subtotalPaise)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="tabular-nums">
              {order.shippingPaise === 0 ? "Free" : formatINR(order.shippingPaise)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-primary">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatINR(order.totalPaise)}</dd>
          </div>
        </dl>
      </section>

      {/* Status history */}
      <section className="space-y-3 rounded-lg border border-border bg-card p-4 sm:p-6">
        <h2 className="font-heading text-lg font-semibold text-primary">Status history</h2>
        {order.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No history recorded yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {order.history.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col gap-0.5 rounded-md border border-border bg-background px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <span className="font-medium text-foreground">
                    {entry.fromStatus ? `${entry.fromStatus} → ${entry.toStatus}` : entry.toStatus}
                  </span>
                  {entry.note && (
                    <p className="break-words text-xs text-muted-foreground">{entry.note}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDateTime(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={pendingTarget !== null} onOpenChange={(open) => !open && setPendingTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>
              Mark order as {pendingTarget ? ORDER_STATUS_LABEL[pendingTarget] : ""}?
            </DialogTitle>
            <DialogDescription>
              {pendingTarget === "confirmed" && !order.stockDeducted
                ? "Confirming this order will atomically reduce product stock for every item."
                : pendingTarget === "cancelled" && order.status === "confirmed" && order.stockDeducted
                  ? "Cancelling this confirmed, unshipped order will restore product stock once."
                  : "This transition will be recorded in the order history."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingTarget(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={pendingTarget === "cancelled" ? "destructive" : "default"}
              loading={isPending}
              onClick={() => pendingTarget && executeStatusChange(pendingTarget)}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
