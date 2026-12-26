import { describe, expect, it, vi } from "vitest";
import { shippingReturnsHighlights } from "@/config/product-page";
import {
  buildCustomerConfirmationEmailHtml,
  buildStoreAlertEmailHtml,
  escapeHtml,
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
});
