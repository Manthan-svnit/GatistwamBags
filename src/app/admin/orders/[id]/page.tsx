import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminSessionRefresh } from "@/components/admin/admin-session-refresh";
import { OrderDetailManager } from "@/components/admin/order-detail-manager";
import { getAdminOrderById, type OrdersDbClient } from "@/lib/admin/orders";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";

export const metadata: Metadata = {
  title: "Order detail",
  robots: { index: false, follow: false },
};

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({ params }: AdminOrderDetailPageProps) {
  const { id } = await params;
  await requireAdmin({ next: `/admin/orders/${id}` });

  const supabase = (await createSupabaseServerClient()) as unknown as OrdersDbClient;
  const order = await getAdminOrderById(supabase, id);
  if (!order) {
    notFound();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <AdminSessionRefresh />

      <div className="space-y-2 border-b border-border pb-5">
        <Link
          href="/admin/orders"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to orders</span>
        </Link>
        <h1 className="font-heading text-3xl font-bold text-primary">
          Order {order.orderNumber}
        </h1>
      </div>

      <OrderDetailManager order={order} />
    </div>
  );
}
