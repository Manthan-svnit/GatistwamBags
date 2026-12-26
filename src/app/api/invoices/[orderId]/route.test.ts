import { beforeEach, describe, expect, it, vi } from "vitest";

const getUserMock = vi.fn();
const maybeSingleMock = vi.fn();

vi.mock("@/lib/auth/supabase-server", () => ({
  createSupabaseRouteClient: async () => ({
    auth: { getUser: getUserMock },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: maybeSingleMock,
        }),
      }),
    }),
  }),
}));

const ORDER_ID = "11111111-1111-4111-8111-111111111111";

describe("GET /api/invoices/[orderId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 for unauthenticated guests", async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: null });
    const { GET } = await import("./route");
    const res = await GET(new Request("https://gatistwam.in/api/invoices/" + ORDER_ID), {
      params: Promise.resolve({ orderId: ORDER_ID }),
    });
    expect(res.status).toBe(401);
  });

  it("returns 404 when invoice is missing or blocked by RLS", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "u-1" } }, error: null });
    maybeSingleMock.mockResolvedValue({ data: null, error: null });
    const { GET } = await import("./route");
    const res = await GET(new Request("https://gatistwam.in/api/invoices/" + ORDER_ID), {
      params: Promise.resolve({ orderId: ORDER_ID }),
    });
    expect(res.status).toBe(404);
  });

  it("returns 409 when gst_blocked is true", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "u-1" } }, error: null });
    maybeSingleMock.mockResolvedValue({
      data: {
        id: "inv-1",
        order_id: ORDER_ID,
        invoice_number: "GTW-INV-00001",
        invoice_date: "2026-12-26T06:00:00.000Z",
        is_gst_invoice: false,
        gst_blocked: true,
        business_snapshot: { brand: "Gatistwam", business_name: "", address: "", email: "", phone: "", gstin: "24AAAAA0000A1Z5" },
        customer_snapshot: { name: "A", email: "a@b.com", phone: "9876543210", address_line1: "1", address_line2: null, city: "X", state: "Y", pin_code: "380001" },
        order_snapshot: { order_number: "GTW-1", payment_status: "unpaid", payment_method: "Direct / Manual", subtotal_paise: 10000, shipping_paise: 9900, total_paise: 19900, currency: "INR", items: [] },
        emailed_at: null,
        email_attempts: 0,
      },
      error: null,
    });
    const { GET } = await import("./route");
    const res = await GET(new Request("https://gatistwam.in/api/invoices/" + ORDER_ID), {
      params: Promise.resolve({ orderId: ORDER_ID }),
    });
    expect(res.status).toBe(409);
  });

  it("returns PDF attachment for authorized customer/admin", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "u-1" } }, error: null });
    maybeSingleMock.mockResolvedValue({
      data: {
        id: "inv-1",
        order_id: ORDER_ID,
        invoice_number: "GTW-INV-00001",
        invoice_date: "2026-12-26T06:00:00.000Z",
        is_gst_invoice: false,
        gst_blocked: false,
        business_snapshot: { brand: "Gatistwam", business_name: "Gatistwam", address: "", email: "", phone: "", gstin: "" },
        customer_snapshot: { name: "Aditi", email: "a@b.com", phone: "9876543210", address_line1: "1", address_line2: null, city: "X", state: "Y", pin_code: "380001" },
        order_snapshot: { order_number: "GTW-1", payment_status: "unpaid", payment_method: "Direct / Manual", subtotal_paise: 10000, shipping_paise: 9900, total_paise: 19900, currency: "INR", items: [] },
        emailed_at: null,
        email_attempts: 0,
      },
      error: null,
    });
    const { GET } = await import("./route");
    const res = await GET(new Request("https://gatistwam.in/api/invoices/" + ORDER_ID), {
      params: Promise.resolve({ orderId: ORDER_ID }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain("GTW-INV-00001.pdf");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });
});
