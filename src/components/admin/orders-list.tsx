"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, MessageCircle, Package, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  buildOrderWhatsAppHref,
  ORDER_STATUS_LABEL,
  ORDER_STATUSES,
  type AdminOrderSummary,
  type OrderStatus,
} from "@/lib/admin/orders";
import { formatINR } from "@/lib/money";

export interface OrdersListProps {
  orders: AdminOrderSummary[];
  initialQuery: string;
  initialStatus: string;
}

const statusBadgeVariant: Record<OrderStatus, "new" | "eco" | "handmade" | "sale"> = {
  pending: "handmade",
  confirmed: "new",
  shipped: "new",
  delivered: "eco",
  cancelled: "sale",
};

const selectClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function OrdersList({ orders, initialQuery, initialStatus }: OrdersListProps) {
  const router = useRouter();
  const [q, setQ] = React.useState(initialQuery);
  const [status, setStatus] = React.useState(initialStatus);

  const applyFilters = (next: { q?: string; status?: string }) => {
    const params = new URLSearchParams();
    const nextQ = (next.q ?? q).trim();
    const nextStatus = next.status ?? status;
    if (nextQ) params.set("q", nextQ);
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {orders.length} {orders.length === 1 ? "order" : "orders"}
        </p>
        <Button asChild variant="outline">
          <a href="/api/admin/export/orders" download>
            <Download className="size-4" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
        </Button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters({ q });
        }}
        className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-[1fr_180px_auto] sm:items-end"
      >
        <div className="space-y-1">
          <Label htmlFor="admin-order-search">Search</Label>
          <Input
            id="admin-order-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Order #, name, email, phone..."
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="admin-order-status">Status</Label>
          <select
            id="admin-order-status"
            value={status}
            onChange={(e) => {
              const nextStatus = e.target.value;
              setStatus(nextStatus);
              applyFilters({ status: nextStatus });
            }}
            className={selectClassName}
          >
            <option value="all">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" variant="outline">
          <Search className="size-4" aria-hidden="true" />
          <span>Search</span>
        </Button>
      </form>

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package className="size-6" />}
          title="No orders match"
          description="New customer orders will appear here."
        />
      ) : (
        <ul aria-label="Orders" className="space-y-3">
          {orders.map((order) => (
            <li
              key={order.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="font-mono text-sm font-bold text-primary underline-offset-4 hover:text-brand hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                  <Badge variant={statusBadgeVariant[order.status]}>
                    {ORDER_STATUS_LABEL[order.status]}
                  </Badge>
                  <Badge variant={order.paymentStatus === "paid" ? "eco" : "handmade"}>
                    {order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                  </Badge>
                </div>

                <p className="break-words text-sm font-medium text-foreground">
                  {order.contactName} · <span className="tabular-nums">{formatINR(order.totalPaise)}</span>
                </p>
                <p className="break-all text-xs text-muted-foreground">
                  {order.contactPhone} · {order.city}, {order.state} · {formatShortDate(order.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <Button asChild variant="outline">
                  <a
                    href={buildOrderWhatsAppHref(order)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp ${order.contactName} for order ${order.orderNumber}`}
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </Button>
                <Button asChild>
                  <Link href={`/admin/orders/${order.id}`}>View</Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
