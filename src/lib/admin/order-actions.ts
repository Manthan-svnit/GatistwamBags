"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import { sendInvoiceEmail } from "@/lib/email/resend";
import { generateInvoicePdf } from "@/lib/invoice/pdf";
import { mapRawInvoice } from "@/lib/invoice/types";
import {
  orderStatusSchema,
  paymentStatusSchema,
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

  const supabase = await createSupabaseRouteClient();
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
