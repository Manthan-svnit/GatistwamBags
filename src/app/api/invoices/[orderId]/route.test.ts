import { describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const ORDER_ID = "11111111-1111-4111-8111-111111111111";

vi.mock("@/lib/auth/supabase-server", () => ({
  createSupabaseRouteClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: "inv-1",
              order_id: ORDER_ID,
              invoice_number: "GTW-INV-00009",
              invoice_date: "2026-12-25T10:00:00.000Z",
              is_gst_invoice: false,
              gst_blocked: false,
              cancelled_at: "2026-12-26T09:00:00.000Z",
              cancelled_reason: "Customer asked to cancel",
              business_snapshot: {
                brand: "Gatistwam",
                business_name: "Gatistwam",
                address: "",
                email: "",
                phone: "",
                gstin: "",
              },
              customer_snapshot: {
                name: "Aditi Rao",
                email: "aditi@example.com",
                phone: "9876543210",
                address_line1: "12 MG Road",
                address_line2: null,
                city: "Ahmedabad",
                state: "Gujarat",
                pin_code: "380001",
              },
              order_snapshot: {
                order_number: "GTW-CANC9999",
                payment_status: "unpaid",
                payment_method: "Direct / Manual",
                subtotal_paise: 50000,
                shipping_paise: 9900,
                total_paise: 59900,
                currency: "INR",
                items: [],
              },
              emailed_at: null,
              email_attempts: 0,
            },
            error: null,
          }),
        }),
      }),
    }),
  }),
}));

describe("GET /api/invoices/[orderId]", () => {
  it("marks cancelled invoices in download filename and response header", async () => {
    const res = await GET(new Request("http://localhost/api/invoices/" + ORDER_ID), {
      params: Promise.resolve({ orderId: ORDER_ID }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain("GTW-INV-00009-CANCELLED.pdf");
    expect(res.headers.get("X-Invoice-Status")).toBe("cancelled");
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
