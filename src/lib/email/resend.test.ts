import { describe, expect, it, vi } from "vitest";
import { shippingReturnsHighlights } from "@/config/product-page";
import {
  buildCustomerConfirmationEmailHtml,
  buildOrderCancellationEmailHtml,
  buildStoreAlertEmailHtml,
  escapeHtml,
  sendOrderCancellationEmail,
  sendOrderEmails,
  type OrderEmailPayload,
} from "./resend";

const sampleOrder: OrderEmailPayload = {
  orderId: "ord-uuid-1",
  orderNumber: "GTW-ABCD1234",
  contactName: 'Aditi <script>alert("xss")</script>',
  contactEmail: "aditi@example.com",
  contactPhone: "9876543210",
  addressLine1: "12 & 14 MG Road",
  addressLine2: "Near 'Park'",
  city: "Ahmedabad",
  state: "Gujarat",
  pinCode: "380001",
  subtotalPaise: 50000,
  shippingPaise: 9900,
  totalPaise: 59900,
  items: [
    {
      productName: 'Royal X <img src=x onerror=alert(1)>',
      variantLabel: "Green",
      sku: "RX-1",
      unitPricePaise: 50000,
      quantity: 1,
      lineTotalPaise: 50000,
    },
  ],
};

describe("Resend order emails", () => {
  it("escapes all customer-controlled and item HTML characters", () => {
    expect(escapeHtml(`<script>"a"&'b'</script>`)).toBe(
      "&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/script&gt;",
    );

    const storeHtml = buildStoreAlertEmailHtml(sampleOrder);
    expect(storeHtml).not.toContain("<script>");
    expect(storeHtml).not.toContain("<img ");
    expect(storeHtml).toContain("&lt;script&gt;");
    expect(storeHtml).toContain("12 &amp; 14 MG Road");
    expect(storeHtml).toContain("&#39;Park&#39;");

    const customerHtml = buildCustomerConfirmationEmailHtml(sampleOrder);
    expect(customerHtml).not.toContain("<script>");
    expect(customerHtml).toContain("confirm your order and arrange payment");
    expect(customerHtml).toContain("₹599");
  });

  it("skips cleanly when Resend env vars are missing", async () => {
    const fetchSpy = vi.fn();
    const res = await sendOrderEmails(sampleOrder, { env: null, fetchImpl: fetchSpy });
    expect(res).toEqual({ storeAlertSent: false, customerSent: false, skipped: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends store alert and customer confirmation with idempotency keys and never throws on error", async () => {
    const fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
    const res = await sendOrderEmails(sampleOrder, {
      env: {
        RESEND_API_KEY: "re_test_key",
        ORDER_EMAIL_FROM: "Gatistwam <orders@gatistwam.in>",
        ORDER_ALERT_EMAIL: "owner@gatistwam.in",
      },
      fetchImpl: fetchSpy as unknown as typeof fetch,
    });

    expect(res).toEqual({ storeAlertSent: true, customerSent: true });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const firstCall = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    const secondCall = fetchSpy.mock.calls[1] as unknown as [string, RequestInit];
    expect(firstCall[0]).toBe("https://api.resend.com/emails");
    expect((firstCall[1].headers as Record<string, string>)["Idempotency-Key"]).toBe(
      "order-alert-ord-uuid-1",
    );
    expect(JSON.parse(firstCall[1].body as string)).toMatchObject({
      to: ["owner@gatistwam.in"],
      reply_to: "aditi@example.com",
    });
    expect((secondCall[1].headers as Record<string, string>)["Idempotency-Key"]).toBe(
      "order-confirm-ord-uuid-1",
    );
    expect(JSON.parse(secondCall[1].body as string)).toMatchObject({
      to: ["aditi@example.com"],
      reply_to: "owner@gatistwam.in",
    });

    const failingFetch = vi.fn(async () => {
      throw new Error("Resend down");
    });
    const failedRes = await sendOrderEmails(sampleOrder, {
      env: {
        RESEND_API_KEY: "re_test_key",
        ORDER_EMAIL_FROM: "Gatistwam <orders@gatistwam.in>",
        ORDER_ALERT_EMAIL: "owner@gatistwam.in",
      },
      fetchImpl: failingFetch as unknown as typeof fetch,
    });
    expect(failedRes).toEqual({ storeAlertSent: false, customerSent: false });
  });

  it("matches manual payment wording in product-page highlights", () => {
    const joined = shippingReturnsHighlights.join(" ");
    expect(joined).toMatch(/arranged directly/i);
    expect(joined).not.toMatch(/UPI|cards|netbanking/i);
  });

  it("builds escaped cancellation emails with optional message, invoice note, and paid refund notice", () => {
    const paidHtml = buildOrderCancellationEmailHtml({
      orderId: "ord-1",
      orderNumber: "GTW-CANCEL01",
      contactName: "Aditi <b>Rao</b>",
      contactEmail: "aditi@example.com",
      paymentStatus: "paid",
      subtotalPaise: 50000,
      shippingPaise: 9900,
      totalPaise: 59900,
      items: sampleOrder.items,
      cancellationMessage: "Out of fabric <script>alert(1)</script>\nSorry about this.",
      invoiceNumber: "GTW-INV-00007",
    });

    expect(paidHtml).not.toContain("<script>");
    expect(paidHtml).not.toContain("<b>Rao</b>");
    expect(paidHtml).toContain("Out of fabric &lt;script&gt;alert(1)&lt;/script&gt;<br/>Sorry about this.");
    expect(paidHtml).toContain("GTW-CANCEL01");
    expect(paidHtml).toContain("₹599");
    expect(paidHtml).toContain("contact you regarding the refund");
    expect(paidHtml).not.toMatch(/refunded|money has been returned|business days/i);
    expect(paidHtml).toContain("GTW-INV-00007");
    expect(paidHtml).toContain("marked as cancelled");

    const unpaidHtml = buildOrderCancellationEmailHtml({
      orderId: "ord-2",
      orderNumber: "GTW-CANCEL02",
      contactName: "Aditi Rao",
      contactEmail: "aditi@example.com",
      paymentStatus: "unpaid",
      subtotalPaise: 50000,
      shippingPaise: 0,
      totalPaise: 50000,
      items: sampleOrder.items,
    });
    expect(unpaidHtml).not.toMatch(/refund/i);
    expect(unpaidHtml).not.toContain("Message from Gatistwam");
  });

  it("sends cancellation email with store reply_to, idempotency key, and safe failure handling", async () => {
    const env = {
      RESEND_API_KEY: "re_test_key",
      ORDER_EMAIL_FROM: "Gatistwam <orders@gatistwam.in>",
      ORDER_ALERT_EMAIL: "owner@gatistwam.in",
    };

    const fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
    const okRes = await sendOrderCancellationEmail(
      {
        orderId: "ord-9",
        orderNumber: "GTW-99999999",
        contactName: "Aditi Rao",
        contactEmail: "aditi@example.com",
        paymentStatus: "unpaid",
        subtotalPaise: 50000,
        shippingPaise: 9900,
        totalPaise: 59900,
        items: sampleOrder.items,
      },
      { idempotencyKey: "order-cancel-ord-9", env, fetchImpl: fetchSpy as unknown as typeof fetch },
    );

    expect(okRes).toEqual({ ok: true });
    const call = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect((call[1].headers as Record<string, string>)["Idempotency-Key"]).toBe(
      "order-cancel-ord-9",
    );
    expect(JSON.parse(call[1].body as string)).toMatchObject({
      to: ["aditi@example.com"],
      reply_to: "owner@gatistwam.in",
    });

    const failingRes = await sendOrderCancellationEmail(
      {
        orderId: "ord-9",
        orderNumber: "GTW-99999999",
        contactName: "Aditi Rao",
        contactEmail: "aditi@example.com",
        paymentStatus: "paid",
        subtotalPaise: 50000,
        shippingPaise: 9900,
        totalPaise: 59900,
        items: sampleOrder.items,
      },
      {
        idempotencyKey: "order-cancel-ord-9",
        env,
        fetchImpl: (async () => new Response("error", { status: 500 })) as unknown as typeof fetch,
      },
    );
    expect(failingRes.ok).toBe(false);
    expect(failingRes.error).toContain("500");
  });
});
