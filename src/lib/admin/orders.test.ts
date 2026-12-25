import { describe, expect, it } from "vitest";
import {
  buildOrderWhatsAppHref,
  getAllowedNextStatuses,
  isValidOrderTransition,
  listAdminOrders,
  type OrdersDbClient,
} from "./orders";

function createFakeOrdersClient(rows: unknown[]): OrdersDbClient {
  return {
    from: () => ({
      select: () => ({
        order: async () => ({ data: rows, error: null }),
        eq: () => ({
          order: async () => ({ data: [], error: null }),
          maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
        }),
        in: async () => ({ data: [], error: null }),
      }),
    }),
    rpc: async () => ({ data: null, error: null }),
  };
}

describe("admin order helpers", () => {
  it("enforces valid status transitions and terminal states", () => {
    expect(isValidOrderTransition("pending", "confirmed")).toBe(true);
    expect(isValidOrderTransition("pending", "cancelled")).toBe(true);
    expect(isValidOrderTransition("pending", "delivered")).toBe(false);
    expect(isValidOrderTransition("confirmed", "shipped")).toBe(true);
    expect(isValidOrderTransition("confirmed", "cancelled")).toBe(true);
    expect(isValidOrderTransition("shipped", "cancelled")).toBe(false);
    expect(isValidOrderTransition("shipped", "delivered")).toBe(true);
    expect(getAllowedNextStatuses("delivered")).toEqual([]);
    expect(getAllowedNextStatuses("cancelled")).toEqual([]);
  });

  it("builds a WhatsApp link with +91 prefix and encoded order message", () => {
    const href = buildOrderWhatsAppHref({
      orderNumber: "GTW-12345678",
      contactName: "Aditi Rao",
      contactPhone: "9876543210",
      totalPaise: 59900,
    });
    expect(href).toContain("https://wa.me/919876543210?text=");
    expect(decodeURIComponent(href)).toContain("GTW-12345678");
    expect(decodeURIComponent(href)).toContain("₹599");
  });

  it("filters admin orders by search query and status", async () => {
    const client = createFakeOrdersClient([
      {
        id: "o-1",
        order_number: "GTW-AAA11111",
        status: "pending",
        payment_status: "unpaid",
        contact_name: "Aditi Rao",
        contact_email: "aditi@example.com",
        contact_phone: "9876543210",
        address_line1: "12 MG Road",
        address_line2: null,
        city: "Ahmedabad",
        state: "Gujarat",
        pin_code: "380001",
        subtotal_paise: 50000,
        shipping_paise: 9900,
        total_paise: 59900,
        created_at: "2026-12-25T10:00:00.000Z",
      },
      {
        id: "o-2",
        order_number: "GTW-BBB22222",
        status: "confirmed",
        payment_status: "paid",
        contact_name: "Rahul Mehta",
        contact_email: "rahul@example.com",
        contact_phone: "9123456789",
        address_line1: "45 Park St",
        address_line2: null,
        city: "Surat",
        state: "Gujarat",
        pin_code: "395001",
        subtotal_paise: 120000,
        shipping_paise: 0,
        total_paise: 120000,
        created_at: "2026-12-24T10:00:00.000Z",
      },
    ]);

    const filtered = await listAdminOrders(client, { q: "aditi", status: "pending" });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].orderNumber).toBe("GTW-AAA11111");
    expect(filtered[0].paymentStatus).toBe("unpaid");

    expect(await listAdminOrders(client, { status: "shipped" })).toHaveLength(0);
  });
});
