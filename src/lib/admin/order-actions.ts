"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import {
  orderStatusSchema,
  paymentStatusSchema,
  type OrderStatus,
  type OrdersDbClient,
  type PaymentStatus,
} from "./orders";

export interface OrderActionResult {
  ok: boolean;
  message?: string;
  error?: string;
}

const uuidSchema = z.string().uuid("Invalid order ID.");

export async function transitionOrderStatusAction(
  orderId: string,
  newStatus: OrderStatus,
  note?: string,
): Promise<OrderActionResult> {
  await requireAdmin({ next: `/admin/orders/${orderId}` });

  if (!uuidSchema.safeParse(orderId).success) {
    return { ok: false, error: "Invalid order ID." };
  }

  const parsedStatus = orderStatusSchema.safeParse(newStatus);
  if (!parsedStatus.success) {
    return { ok: false, error: "Invalid order status." };
  }

  const supabase = (await createSupabaseRouteClient()) as unknown as OrdersDbClient;
  const { error } = await supabase.rpc("admin_transition_order_status", {
    p_order_id: orderId,
    p_new_status: parsedStatus.data,
    p_note: note?.trim().slice(0, 240) || null,
  });

  if (error) {
    return { ok: false, error: error.message || "Could not update order status." };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/products");
  revalidatePath("/account");
  return { ok: true, message: `Order updated to ${parsedStatus.data}.` };
}

export async function setOrderPaymentStatusAction(
  orderId: string,
  paymentStatus: PaymentStatus,
): Promise<OrderActionResult> {
  await requireAdmin({ next: `/admin/orders/${orderId}` });

  if (!uuidSchema.safeParse(orderId).success) {
    return { ok: false, error: "Invalid order ID." };
  }

  const parsed = paymentStatusSchema.safeParse(paymentStatus);
  if (!parsed.success) {
    return { ok: false, error: "Invalid payment status." };
  }

  const supabase = (await createSupabaseRouteClient()) as unknown as OrdersDbClient;
  const { error } = await supabase.rpc("admin_set_order_payment_status", {
    p_order_id: orderId,
    p_payment_status: parsed.data,
  });

  if (error) {
    return { ok: false, error: error.message || "Could not update payment status." };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/account");
  return { ok: true, message: `Payment marked as ${parsed.data}.` };
}
