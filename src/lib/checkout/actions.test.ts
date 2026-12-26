import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const getUserMock = vi.fn();
const sendOrderEmailsMock = vi.fn();
const verifyTurnstileMock = vi.fn();
let mockTurnstileSecret: string | null = null;
let mockCatalogSource: "sample" | "supabase" = "supabase";

vi.mock("next/headers", () => ({
  headers: async () => ({ get: () => null }),
}));

vi.mock("@/lib/auth/supabase-server", () => ({
  createSupabaseRouteClient: async () => ({
    auth: {
      getUser: (...args: unknown[]) => getUserMock(...args),
    },
    rpc: (...args: unknown[]) => rpcMock(...args),
  }),
}));

vi.mock("@/lib/email/resend", () => ({
  sendOrderEmails: (...args: unknown[]) => sendOrderEmailsMock(...args),
}));

vi.mock("./turnstile", () => ({
  verifyTurnstileToken: (...args: unknown[]) => verifyTurnstileMock(...args),
}));

vi.mock("@/lib/server-env", () => ({
  readCatalogSource: () => mockCatalogSource,
  getTurnstileSecretKey: () => mockTurnstileSecret,
}));

const validInput = {
  idempotencyKey: "33333333-3333-4333-8333-333333333333",
  name: "Aditi Rao",
  email: "aditi@example.com",
  phone: "9876543210",
  addressLine1: "12 MG Road",
  addressLine2: "",
  city: "Ahmedabad",
  state: "Gujarat",
  pinCode: "380001",
  items: [
    {
      productId: "11111111-1111-4111-8111-111111111111",
      variantId: "22222222-2222-4222-8222-222222222222",
      quantity: 1,
    },
  ],
  turnstileToken: "cf-tok-123",
};

describe("placePendingOrderAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTurnstileSecret = null;
    mockCatalogSource = "supabase";
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    vi.stubEnv("CHECKOUT_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "test");
  });

  it("sends emails for new orders, skips on duplicate, and never fails order when email throws", async () => {
    rpcMock.mockResolvedValueOnce({
      data: {
        order_id: "ord-1",
        order_number: "GTW-11111111",
        status: "pending",
        subtotal_paise: 50000,
        shipping_paise: 9900,
        total_paise: 59900,
        duplicate: false,
        items: [
          {
            product_name: "Royal X bag",
            variant_label: "Green",
            sku: "RX-1",
            unit_price_paise: 50000,
            quantity: 1,
            line_total_paise: 50000,
          },
        ],
      },
      error: null,
    });
    sendOrderEmailsMock.mockRejectedValueOnce(new Error("Resend crashed"));

    const { placePendingOrderAction } = await import("./actions");
    const first = await placePendingOrderAction(validInput);
    expect(first.ok).toBe(true);
    expect(sendOrderEmailsMock).toHaveBeenCalledTimes(1);

    rpcMock.mockResolvedValueOnce({
      data: {
        order_id: "ord-1",
        order_number: "GTW-11111111",
        status: "pending",
        subtotal_paise: 50000,
        shipping_paise: 9900,
        total_paise: 59900,
        duplicate: true,
        items: [],
      },
      error: null,
    });
    const second = await placePendingOrderAction(validInput);
    expect(second.ok).toBe(true);
    expect(sendOrderEmailsMock).toHaveBeenCalledTimes(1); // still 1 — no duplicate email!
  });

  it("blocks orders when Turnstile fails or is missing in production", async () => {
    mockTurnstileSecret = "cf-secret";
    verifyTurnstileMock.mockResolvedValueOnce({ ok: false, error: "Bot check failed." });

    const { placePendingOrderAction } = await import("./actions");
    const failed = await placePendingOrderAction(validInput);
    expect(failed).toEqual({ ok: false, error: "Bot check failed." });
    expect(rpcMock).not.toHaveBeenCalled();

    mockTurnstileSecret = null;
    vi.stubEnv("NODE_ENV", "production");
    const prodBlocked = await placePendingOrderAction(validInput);
    expect(prodBlocked.ok).toBe(false);
    expect(prodBlocked.error).toMatch(/verification is not configured/i);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests before Turnstile or order creation", async () => {
    getUserMock.mockResolvedValueOnce({ data: { user: null }, error: null });
    mockTurnstileSecret = "cf-secret";

    const { placePendingOrderAction } = await import("./actions");
    const res = await placePendingOrderAction(validInput);
    expect(res).toEqual({
      ok: false,
      code: "UNAUTHENTICATED",
      error: "You have to sign in first to place an order.",
    });
    expect(verifyTurnstileMock).not.toHaveBeenCalled();
    expect(rpcMock).not.toHaveBeenCalled();
  });
});
