import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminSessionRefresh } from "@/components/admin/admin-session-refresh";
import { OrdersList } from "@/components/admin/orders-list";
import { listAdminOrders, type OrdersDbClient } from "@/lib/admin/orders";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

interface AdminOrdersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  await requireAdmin({ next: "/admin/orders" });

  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status) || "all";

  const supabase = (await createSupabaseServerClient()) as unknown as OrdersDbClient;
  const orders = await listAdminOrders(supabase, { q, status });

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <AdminSessionRefresh />

      <div className="space-y-2 border-b border-border pb-5">
        <Link
          href="/admin"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to dashboard</span>
        </Link>
        <h1 className="font-heading text-3xl font-bold text-primary">Orders</h1>
        <p className="text-sm text-muted-foreground">
          Review orders, contact customers on WhatsApp, update status, and mark payment.
        </p>
      </div>

      <OrdersList orders={orders} initialQuery={q} initialStatus={status} />
    </div>
  );
}
