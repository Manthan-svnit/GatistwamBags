import { describe, expect, it, vi } from "vitest";
import {
  calculateShippingPaise,
  checkoutFormSchema,
  createPendingOrderViaRpc,
  isCheckoutEnabled,
  type OrderRpcClient,
} from "./orders";

const PROD_ID = "11111111-1111-4111-8111-111111111111";
const VAR_ID = "22222222-2222-4222-8222-222222222222";
const IDEM_KEY = "33333333-3333-4333-8333-333333333333";

describe("checkout order helpers", () => {
  it("keeps checkout disabled on production unless CHECKOUT_ENABLED=true", () => {
    expect(isCheckoutEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(isCheckoutEnabled({ NODE_ENV: "production", CHECKOUT_ENABLED: "false" })).toBe(false);
    expect(isCheckoutEnabled({ NODE_ENV: "production", CHECKOUT_ENABLED: "true" })).toBe(true);
    expect(isCheckoutEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(isCheckoutEnabled({ NODE_ENV: "development", CHECKOUT_ENABLED: "false" })).toBe(false);
  });

  it("calculates free shipping from 99900 paise and never invents a fee when unset", () => {
    expect(calculateShippingPaise(99900, null)).toBe(0);
    expect(calculateShippingPaise(150000, 6000)).toBe(0);
    expect(calculateShippingPaise(50000, 6000)).toBe(6000);
    expect(calculateShippingPaise(50000, null)).toBeNull();
    expect(calculateShippingPaise(50000, -100)).toBeNull();
  });

  it("validates Indian contact, PIN code, idempotency key, and quantity caps", () => {
    const valid = checkoutFormSchema.safeParse({
      idempotencyKey: IDEM_KEY,
      name: "Aditi Rao",
      email: "aditi@example.com",
      phone: "+91 98765 43210",
      addressLine1: "12 MG Road",
      addressLine2: "",
      city: "Ahmedabad",
      state: "Gujarat",
      pinCode: "380001",
      items: [{ productId: PROD_ID, variantId: VAR_ID, quantity: 2 }],
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.phone).toBe("9876543210");
      expect(valid.data.addressLine2).toBeNull();
    }

    expect(
      checkoutFormSchema.safeParse({
        idempotencyKey: "short",
        name: "Aditi",
        email: "aditi@example.com",
        phone: "9876543210",
        addressLine1: "12 MG Road",
        addressLine2: "",
        city: "Ahmedabad",
        state: "Gujarat",
        pinCode: "380001",
        items: [{ productId: PROD_ID, variantId: VAR_ID, quantity: 1 }],
      }).success,
    ).toBe(false);

    expect(
      checkoutFormSchema.safeParse({
        idempotencyKey: IDEM_KEY,
        name: "Aditi",
        email: "aditi@example.com",
        phone: "9876543210",
        addressLine1: "12 MG Road",
        addressLine2: "",
        city: "Ahmedabad",
        state: "Gujarat",
        pinCode: "380001",
        items: [{ productId: PROD_ID, variantId: VAR_ID, quantity: 11 }],
      }).success,
    ).toBe(false);
  });

  it("calls create_pending_order RPC without sending any client price or total fields", async () => {
    const rpcSpy = vi.fn(async () => ({
      data: {
        order_id: "ord-1",
        order_number: "GTW-12345678",
        status: "pending_payment",
        subtotal_paise: 50000,
        shipping_paise: 6000,
        total_paise: 56000,
        duplicate: true,
      },
      error: null,
    }));

    const client: OrderRpcClient = { rpc: rpcSpy };
    const result = await createPendingOrderViaRpc(client, {
      idempotencyKey: IDEM_KEY,
      name: "Aditi Rao",
      email: "aditi@example.com",
      phone: "9876543210",
      addressLine1: "12 MG Road",
      addressLine2: null,
      city: "Ahmedabad",
      state: "Gujarat",
      pinCode: "380001",
      items: [{ productId: PROD_ID, variantId: VAR_ID, quantity: 2 }],
    });

    expect(result).toEqual({
      ok: true,
      order: {
        orderId: "ord-1",
        orderNumber: "GTW-12345678",
        status: "pending_payment",
        subtotalPaise: 50000,
        shippingPaise: 6000,
        totalPaise: 56000,
        duplicate: true,
        items: [],
      },
    });

    const [fnName, args] = rpcSpy.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(fnName).toBe("create_pending_order");
    expect(JSON.stringify(args)).not.toMatch(/price|total|shipping/i);
  });
});
