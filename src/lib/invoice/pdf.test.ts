import { describe, expect, it, vi } from "vitest";
import { sendInvoiceEmail } from "@/lib/email/resend";
import { generateInvoicePdf } from "./pdf";
import { formatINRForPdf, type InvoiceRecord } from "./types";

const sampleInvoice: InvoiceRecord = {
  id: "inv-1",
  orderId: "ord-1",
  invoiceNumber: "GTW-INV-00001",
  invoiceDate: "2026-12-26T06:00:00.000Z",
  isGstInvoice: false,
  gstBlocked: false,
  business: {
    brand: "Gatistwam",
    business_name: "Gatistwam Handmade Bags",
    address: "12 Craft Lane, Ahmedabad, Gujarat",
    email: "hello@gatistwam.in",
    phone: "9876543210",
    gstin: "",
  },
  customer: {
    name: "Aditi Rao",
    email: "aditi@example.com",
    phone: "9876543210",
    address_line1: "45 MG Road",
    address_line2: null,
    city: "Ahmedabad",
    state: "Gujarat",
    pin_code: "380001",
  },
  order: {
    order_number: "GTW-ABCD1234",
    payment_status: "unpaid",
    payment_method: "Direct / Manual",
    subtotal_paise: 50000,
    shipping_paise: 9900,
    total_paise: 59900,
    currency: "INR",
    items: [
      {
        product_name: "Royal X bag",
        variant_label: "Green / Large",
        sku: "GTW-RX-01",
        quantity: 1,
        unit_price_paise: 50000,
        line_total_paise: 50000,
      },
    ],
  },
  emailedAt: null,
  emailAttempts: 0,
};

describe("invoice PDF generation & emailing", () => {
  it("formats Indian rupee amounts safely for built-in PDF Helvetica font", () => {
    expect(formatINRForPdf(129900)).toBe("Rs. 1,299");
    expect(formatINRForPdf(129950)).toBe("Rs. 1,299.50");
    expect(formatINRForPdf(12345600)).toBe("Rs. 1,23,456");
  });

  it("generates a valid PDF without GST tax lines and blocks when gstBlocked=true", async () => {
    const bytes = await generateInvoicePdf(sampleInvoice);
    const header = new TextDecoder().decode(bytes.subarray(0, 5));
    expect(header).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(1000);

    await expect(
      generateInvoicePdf({ ...sampleInvoice, gstBlocked: true }),
    ).rejects.toThrow(/GSTIN is configured/i);
  });

  it("renders a valid cancelled invoice PDF distinct from an active invoice", async () => {
    const activeBytes = await generateInvoicePdf(sampleInvoice);
    const cancelledBytes = await generateInvoicePdf({
      ...sampleInvoice,
      cancelledAt: "2026-12-26T09:00:00.000Z",
      cancelledReason: "Customer requested cancellation",
    });

    const header = new TextDecoder().decode(cancelledBytes.subarray(0, 5));
    expect(header).toBe("%PDF-");
    expect(cancelledBytes.byteLength).toBeGreaterThan(activeBytes.byteLength);
  });

  it("sends invoice email with base64 PDF attachment and reply_to", async () => {
    const fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
    const res = await sendInvoiceEmail({
      to: "aditi@example.com",
      customerName: "Aditi Rao",
      orderNumber: "GTW-ABCD1234",
      invoiceNumber: "GTW-INV-00001",
      pdfBytes: new Uint8Array([37, 80, 68, 70]),
      idempotencyKey: "invoice-inv-1",
      env: {
        RESEND_API_KEY: "re_test",
        ORDER_EMAIL_FROM: "Gatistwam <orders@gatistwam.in>",
        ORDER_ALERT_EMAIL: "owner@gatistwam.in",
      },
      fetchImpl: fetchSpy as unknown as typeof fetch,
    });

    expect(res).toEqual({ ok: true });
    const call = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(call[1].body as string) as {
      reply_to: string;
      attachments: Array<{ filename: string; content: string }>;
    };
    expect(body.reply_to).toBe("owner@gatistwam.in");
    expect(body.attachments[0].filename).toBe("GTW-INV-00001.pdf");
    expect(body.attachments[0].content).toBe(btoa("%PDF"));
  });
});
