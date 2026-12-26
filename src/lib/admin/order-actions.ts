"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import { sendInvoiceEmail, sendOrderCancellationEmail } from "@/lib/email/resend";
import { generateInvoicePdf } from "@/lib/invoice/pdf";
import { mapRawInvoice } from "@/lib/invoice/types";
import {
  cancellationMessageSchema,
  getAdminOrderById,
  orderStatusSchema,
  paymentStatusSchema,
  type AdminOrderDetail,
  type OrdersDbClient,
  type OrderStatus,
  type PaymentStatus,
} from "./orders";

export interface OrderActionResult {
  ok: boolean;
  message?: string;
  error?: string;
}

const uuidSchema = z.string().uuid("Invalid order ID.");

async function ensureAndSendInvoice({
  orderId,
  forceResend,
}: {
  orderId: string;
  forceResend: boolean;
}): Promise<{ ok: boolean; warning?: string; invoiceNumber?: string }> {
  const supabase = await createSupabaseRouteClient();
  const { data: rawInvoice, error: rpcError } = await supabase.rpc("admin_ensure_order_invoice", {
    p_order_id: orderId,
  });

  if (rpcError || !rawInvoice) {
    return {
      ok: false,
      warning: `Could not create invoice: ${rpcError?.message ?? "unknown error"}`,
    };
  }

  const invoice = mapRawInvoice(rawInvoice as Record<string, unknown>);
  if (!invoice) {
    return { ok: false, warning: "Invoice data could not be read." };
  }

  if (invoice.gstBlocked) {
    return {
      ok: false,
      invoiceNumber: invoice.invoiceNumber,
      warning:
        "GSTIN is configured in site settings, so the invoice email was NOT sent. Configure GST rules (HSN, rate, CGST/SGST/IGST) before sending tax invoices.",
    };
  }

  // Prevent duplicate automatic sends on confirm.
  if (!forceResend && invoice.emailedAt) {
    return { ok: true, invoiceNumber: invoice.invoiceNumber };
  }

  try {
    const pdfBytes = await generateInvoicePdf(invoice);
    const idempotencyKey = forceResend
      ? `invoice-resend-${invoice.id}-${invoice.emailAttempts + 1}`
      : `invoice-${invoice.id}`;

    const emailResult = await sendInvoiceEmail({
      to: invoice.customer.email,
      customerName: invoice.customer.name,
      orderNumber: invoice.order.order_number,
      invoiceNumber: invoice.invoiceNumber,
      pdfBytes,
      idempotencyKey,
    });

    if (emailResult.skipped) {
      return {
        ok: false,
        invoiceNumber: invoice.invoiceNumber,
        warning: "Invoice saved, but email was skipped because Resend env vars are not set.",
      };
    }

    if (!emailResult.ok) {
      console.error("Invoice email failed:", emailResult.error);
      return {
        ok: false,
        invoiceNumber: invoice.invoiceNumber,
        warning: `Invoice ${invoice.invoiceNumber} created, but emailing it failed. You can download or resend it below.`,
      };
    }

    await supabase
      .from("invoices")
      .update({
        emailed_at: new Date().toISOString(),
        email_attempts: invoice.emailAttempts + 1,
      })
      .eq("id", invoice.id);

    return { ok: true, invoiceNumber: invoice.invoiceNumber };
  } catch (err) {
    console.error("Invoice PDF/email error:", err instanceof Error ? err.message : "unknown");
    return {
      ok: false,
      invoiceNumber: invoice.invoiceNumber,
      warning: `Invoice ${invoice.invoiceNumber} created, but sending the PDF failed. You can retry later.`,
    };
  }
}

async function dispatchCancellationEmail({
  supabase,
  order,
  forceResend,
}: {
  supabase: Awaited<ReturnType<typeof createSupabaseRouteClient>>;
  order: AdminOrderDetail;
  forceResend: boolean;
}): Promise<{ ok: boolean; warning?: string; skippedAlreadySent?: boolean }> {
  // Never send duplicate automatic cancellation emails.
  if (!forceResend && order.cancellationEmailSentAt) {
    return { ok: true, skippedAlreadySent: true };
  }

  const nextAttempt = (order.cancellationEmailAttempts ?? 0) + 1;
  const idempotencyKey = forceResend
    ? `order-cancel-resend-${order.id}-${nextAttempt}`
    : `order-cancel-${order.id}`;

  const emailResult = await sendOrderCancellationEmail(
    {
      orderId: order.id,
      orderNumber: order.orderNumber,
      contactName: order.contactName,
      contactEmail: order.contactEmail,
      paymentStatus: order.paymentStatus,
      subtotalPaise: order.subtotalPaise,
      shippingPaise: order.shippingPaise,
      totalPaise: order.totalPaise,
      items: order.items.map((item) => ({
        productName: item.productName,
        variantLabel: item.variantLabel,
        sku: item.sku,
        unitPricePaise: item.unitPricePaise,
        quantity: item.quantity,
        lineTotalPaise: item.lineTotalPaise,
      })),
      cancellationMessage: order.cancellationMessage ?? null,
      invoiceNumber: order.invoice?.invoiceNumber ?? null,
    },
    { idempotencyKey },
  );

  const errorText = emailResult.ok
    ? null
    : emailResult.skipped
      ? "Resend env vars are not configured."
      : (emailResult.error ?? "Failed to send cancellation email.");

  const { error: recordError } = await supabase.rpc("admin_record_cancellation_email_result", {
    p_order_id: order.id,
    p_sent: emailResult.ok,
    p_error: errorText,
  });
  if (recordError) {
    console.error("Failed to record cancellation email status:", recordError.message);
  }

  if (!emailResult.ok) {
    return {
      ok: false,
      warning: emailResult.skipped
        ? "Cancellation email was skipped because Resend env vars are not set. You can resend it later."
        : "Cancellation email could not be sent. You can resend it below.",
    };
  }

  return { ok: true };
}

export async function transitionOrderStatusAction(
  orderId: string,
  newStatus: OrderStatus,
  note?: string,
  customerMessage?: string,
): Promise<OrderActionResult> {
  await requireAdmin({ next: `/admin/orders/${orderId}` });

  if (!uuidSchema.safeParse(orderId).success) {
    return { ok: false, error: "Invalid order ID." };
  }

  const parsedStatus = orderStatusSchema.safeParse(newStatus);
  if (!parsedStatus.success) {
    return { ok: false, error: "Invalid order status." };
  }

  const supabase = await createSupabaseRouteClient();

  if (parsedStatus.data === "cancelled") {
    const parsedMessage = cancellationMessageSchema.safeParse(customerMessage ?? "");
    if (!parsedMessage.success) {
      return {
        ok: false,
        error: parsedMessage.error.issues[0]?.message ?? "Message to customer is too long.",
      };
    }

    const { data: cancelResult, error } = await supabase.rpc("admin_cancel_order", {
      p_order_id: orderId,
      p_internal_note: note?.trim().slice(0, 240) || null,
      p_customer_message: parsedMessage.data || null,
    });

    if (error) {
      return { ok: false, error: error.message || "Could not cancel order." };
    }

    const transitioned = Boolean(
      (cancelResult as { transitioned?: boolean } | null)?.transitioned,
    );

    let message = "Order was already cancelled.";
    if (transitioned) {
      const freshOrder = await getAdminOrderById(supabase as unknown as OrdersDbClient, orderId);
      if (!freshOrder) {
        message = "Order cancelled, but email could not be queued. You can resend it below.";
      } else {
        const emailOutcome = await dispatchCancellationEmail({
          supabase,
          order: freshOrder,
          forceResend: false,
        });
        message = emailOutcome.ok
          ? "Order cancelled and cancellation email sent."
          : `Order cancelled. ${emailOutcome.warning ?? "Cancellation email failed."}`;
      }
    }

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath("/admin/products");
    revalidatePath("/account");
    return { ok: true, message };
  }

  const { error } = await supabase.rpc("admin_transition_order_status", {
    p_order_id: orderId,
    p_new_status: parsedStatus.data,
    p_note: note?.trim().slice(0, 240) || null,
  });

  if (error) {
    return { ok: false, error: error.message || "Could not update order status." };
  }

  let message = `Order updated to ${parsedStatus.data}.`;

  // Generate and email invoice when confirmed. Email/PDF failure NEVER undoes confirmation.
  if (parsedStatus.data === "confirmed") {
    const invoiceOutcome = await ensureAndSendInvoice({ orderId, forceResend: false });
    if (invoiceOutcome.warning) {
      message = `Order confirmed. ${invoiceOutcome.warning}`;
    } else if (invoiceOutcome.invoiceNumber) {
      message = `Order confirmed and invoice ${invoiceOutcome.invoiceNumber} emailed.`;
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/products");
  revalidatePath("/account");
  return { ok: true, message };
}

export async function resendCancellationEmailAction(orderId: string): Promise<OrderActionResult> {
  await requireAdmin({ next: `/admin/orders/${orderId}` });

  if (!uuidSchema.safeParse(orderId).success) {
    return { ok: false, error: "Invalid order ID." };
  }

  const supabase = await createSupabaseRouteClient();
  const order = await getAdminOrderById(supabase as unknown as OrdersDbClient, orderId);
  if (!order) {
    return { ok: false, error: "Order not found." };
  }
  if (order.status !== "cancelled") {
    return { ok: false, error: "Cancellation email can only be sent for cancelled orders." };
  }

  const outcome = await dispatchCancellationEmail({
    supabase,
    order,
    forceResend: true,
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);

  if (!outcome.ok) {
    return { ok: false, error: outcome.warning ?? "Could not resend cancellation email." };
  }
  return { ok: true, message: "Cancellation email sent to the customer." };
}

export async function resendOrderInvoiceAction(orderId: string): Promise<OrderActionResult> {
  await requireAdmin({ next: `/admin/orders/${orderId}` });

  if (!uuidSchema.safeParse(orderId).success) {
    return { ok: false, error: "Invalid order ID." };
  }

  const outcome = await ensureAndSendInvoice({ orderId, forceResend: true });
  revalidatePath(`/admin/orders/${orderId}`);

  if (!outcome.ok) {
    return { ok: false, error: outcome.warning ?? "Could not send invoice email." };
  }

  return {
    ok: true,
    message: `Invoice ${outcome.invoiceNumber ?? ""} emailed to the customer.`,
  };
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

  const supabase = await createSupabaseRouteClient();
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
