import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import { generateInvoicePdf } from "@/lib/invoice/pdf";
import { mapRawInvoice } from "@/lib/invoice/types";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await context.params;
  if (!uuidSchema.safeParse(orderId).success) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const supabase = await createSupabaseRouteClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // RLS guarantees customers can read ONLY their own invoice and admins can read all.
  const { data, error } = await supabase
    .from("invoices")
    .select(
      "id, order_id, invoice_number, invoice_date, is_gst_invoice, gst_blocked, business_snapshot, customer_snapshot, order_snapshot, emailed_at, email_attempts, cancelled_at, cancelled_reason",
    )
    .eq("order_id", orderId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Could not load invoice" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const invoice = mapRawInvoice(data as Record<string, unknown>);
  if (!invoice) {
    return NextResponse.json({ error: "Invalid invoice record" }, { status: 500 });
  }

  if (invoice.gstBlocked) {
    return NextResponse.json(
      {
        error:
          "GSTIN is configured, so GST tax rules must be configured before generating invoices.",
      },
      { status: 409 },
    );
  }

  const pdfBytes = await generateInvoicePdf(invoice);
  const isCancelled = Boolean(invoice.cancelledAt);
  const filename = isCancelled
    ? `${invoice.invoiceNumber}-CANCELLED.pdf`
    : `${invoice.invoiceNumber}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(isCancelled ? { "X-Invoice-Status": "cancelled" } : {}),
    },
  });
}
