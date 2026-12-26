import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  resendCancellationEmailAction,
  transitionOrderStatusAction,
} from "./order-actions";
import { MAX_CANCELLATION_MESSAGE_LENGTH } from "./orders";

const ORDER_ID = "11111111-1111-4111-8111-111111111111";

const mockRequireAdmin = vi.fn(async (_opts?: unknown) => ({
  userId: "admin-1",
  email: "admin@gatistwam.in",
}));
const mockRevalidatePath = vi.fn();
const mockSendOrderCancellationEmail = vi.fn();
const mockRpc = vi.fn();
const mockOrderRow = {
  id: ORDER_ID,
  order_number: "GTW-AAA11111",
  status: "cancelled",
  payment_status: "paid",
  stock_deducted: true,
  stock_restored: true,
  cancellation_message: "Item damaged in final check",
  cancellation_email_status: "pending",
  cancellation_email_sent_at: null as string | null,
  cancellation_email_error: null,
  cancellation_email_attempts: 0,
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
};

vi.mock("next/cache", () => ({
  revalidatePath: (path: string) => mockRevalidatePath(path),
}));

vi.mock("@/lib/auth/require-admin", () => ({
  requireAdmin: (opts: unknown) => mockRequireAdmin(opts),
}));

vi.mock("@/lib/email/resend", () => ({
  sendInvoiceEmail: vi.fn(async () => ({ ok: true })),
  sendOrderCancellationEmail: (...args: unknown[]) => mockSendOrderCancellationEmail(...args),
}));

vi.mock("@/lib/auth/supabase-server", () => ({
  createSupabaseRouteClient: async () => ({
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: table === "orders" ? mockOrderRow : null,
            error: null,
          }),
          order: async () => ({ data: [], error: null }),
        }),
      }),
    }),
  }),
}));

describe("order cancellation actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOrderRow.status = "cancelled";
    mockOrderRow.cancellation_email_sent_at = null;
    mockOrderRow.cancellation_email_attempts = 0;
  });

  it("rejects customer messages over the length limit before calling RPC", async () => {
    const tooLong = "x".repeat(MAX_CANCELLATION_MESSAGE_LENGTH + 1);
    const res = await transitionOrderStatusAction(ORDER_ID, "cancelled", "internal", tooLong);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/500 characters/i);
    expect(mockRpc).not.toHaveBeenCalled();
    expect(mockSendOrderCancellationEmail).not.toHaveBeenCalled();
  });

  it("does not send cancellation email when the cancellation RPC fails", async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: "Cannot cancel shipped order" } });
    const res = await transitionOrderStatusAction(ORDER_ID, "cancelled", "internal", "sorry");
    expect(res).toEqual({ ok: false, error: "Cannot cancel shipped order" });
    expect(mockSendOrderCancellationEmail).not.toHaveBeenCalled();
  });

  it("does not send duplicate automatic emails when order was already cancelled", async () => {
    mockRpc.mockResolvedValueOnce({
      data: { transitioned: false, already_cancelled: true },
      error: null,
    });
    const res = await transitionOrderStatusAction(ORDER_ID, "cancelled", "internal", "sorry");
    expect(res).toEqual({ ok: true, message: "Order was already cancelled." });
    expect(mockSendOrderCancellationEmail).not.toHaveBeenCalled();
  });

  it("keeps cancellation successful when sending the email fails and records failed status", async () => {
    mockRpc
      .mockResolvedValueOnce({ data: { transitioned: true }, error: null })
      .mockResolvedValueOnce({ data: null, error: null });
    mockSendOrderCancellationEmail.mockResolvedValueOnce({
      ok: false,
      error: "Resend responded with status 502",
    });

    const res = await transitionOrderStatusAction(
      ORDER_ID,
      "cancelled",
      "Internal stock note",
      "Item damaged in final check",
    );

    expect(res.ok).toBe(true);
    expect(res.message).toMatch(/Order cancelled/i);
    expect(res.message).toMatch(/resend/i);
    expect(mockRpc).toHaveBeenNthCalledWith(1, "admin_cancel_order", {
      p_order_id: ORDER_ID,
      p_internal_note: "Internal stock note",
      p_customer_message: "Item damaged in final check",
    });
    expect(mockSendOrderCancellationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        orderNumber: "GTW-AAA11111",
        paymentStatus: "paid",
        cancellationMessage: "Item damaged in final check",
      }),
      { idempotencyKey: `order-cancel-${ORDER_ID}` },
    );
    expect(mockRpc).toHaveBeenNthCalledWith(2, "admin_record_cancellation_email_result", {
      p_order_id: ORDER_ID,
      p_sent: false,
      p_error: "Resend responded with status 502",
    });
  });

  it("resends cancellation email with an incremented idempotency key", async () => {
    mockOrderRow.cancellation_email_attempts = 1;
    mockSendOrderCancellationEmail.mockResolvedValueOnce({ ok: true });
    mockRpc.mockResolvedValueOnce({ data: null, error: null });

    const res = await resendCancellationEmailAction(ORDER_ID);
    expect(res.ok).toBe(true);
    expect(mockSendOrderCancellationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: ORDER_ID }),
      { idempotencyKey: `order-cancel-resend-${ORDER_ID}-2` },
    );
    expect(mockRpc).toHaveBeenCalledWith("admin_record_cancellation_email_result", {
      p_order_id: ORDER_ID,
      p_sent: true,
      p_error: null,
    });
  });
});
