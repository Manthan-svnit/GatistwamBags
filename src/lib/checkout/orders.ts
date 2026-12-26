import { z } from "zod";
import { freeShippingThresholdPaise, maxQuantityPerLine } from "@/config/shop";
import {
  INDIAN_PHONE_REGEX,
  INDIAN_PIN_REGEX,
  normalizeIndianPhone,
} from "@/lib/auth/profile";

export const MAX_CHECKOUT_LINES = 50;

export const checkoutOrderItemSchema = z.object({
  productId: z.string().uuid("Invalid product."),
  variantId: z.string().uuid("Invalid variant."),
  quantity: z.number().int().min(1).max(maxQuantityPerLine),
});

export const checkoutFormSchema = z.object({
  idempotencyKey: z
    .string()
    .trim()
    .min(16, "Invalid request key.")
    .max(64, "Invalid request key.")
    .regex(/^[A-Za-z0-9-]+$/, "Invalid request key."),
  name: z.string().trim().min(1, "Enter your full name.").max(80, "Name is too long."),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .transform((v) => normalizeIndianPhone(v))
    .refine((v) => INDIAN_PHONE_REGEX.test(v), {
      message: "Enter a valid 10-digit Indian mobile number.",
    }),
  addressLine1: z
    .string()
    .trim()
    .min(1, "Enter your delivery address.")
    .max(160, "Address line 1 is too long."),
  addressLine2: z
    .string()
    .trim()
    .max(160, "Address line 2 is too long.")
    .transform((v) => (v === "" ? null : v)),
  city: z.string().trim().min(1, "Enter your city.").max(80, "City is too long."),
  state: z.string().trim().min(1, "Select your state.").max(80, "State is too long."),
  pinCode: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ""))
    .refine((v) => INDIAN_PIN_REGEX.test(v), {
      message: "Enter a valid 6-digit Indian PIN code.",
    }),
  items: z
    .array(checkoutOrderItemSchema)
    .min(1, "Your cart is empty.")
    .max(MAX_CHECKOUT_LINES, "Too many items in one order."),
  turnstileToken: z.string().trim().max(4096).optional(),
});

export type CheckoutFormData = z.infer<typeof checkoutFormSchema>;

export interface OrderConfirmationItem {
  productName: string;
  variantLabel: string;
  sku: string | null;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface OrderConfirmation {
  orderId: string;
  orderNumber: string;
  status: string;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  duplicate: boolean;
  items?: OrderConfirmationItem[];
}

/**
 * Keeps checkout disabled on the live/production site until payment integration
 * is ready, unless CHECKOUT_ENABLED="true" is explicitly set.
 */
export function isCheckoutEnabled(
  sourceEnv: Record<string, string | undefined> = process.env,
): boolean {
  if (sourceEnv.CHECKOUT_ENABLED === "true") return true;
  if (sourceEnv.CHECKOUT_ENABLED === "false") return false;
  return sourceEnv.NODE_ENV !== "production";
}

/**
 * Returns shipping fee in integer paise, or null when subtotal is below the
 * free-shipping threshold and no fee has been configured in site_settings.
 * Never invents a default fee.
 */
export function calculateShippingPaise(
  subtotalPaise: number,
  configuredFeePaise: number | null,
): number | null {
  if (subtotalPaise >= freeShippingThresholdPaise) return 0;
  if (
    configuredFeePaise === null ||
    !Number.isInteger(configuredFeePaise) ||
    configuredFeePaise < 0
  ) {
    return null;
  }
  return configuredFeePaise;
}

export interface OrderRpcClient {
  rpc(
    fn: string,
    args: Record<string, unknown>,
  ): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

export async function createPendingOrderViaRpc(
  client: OrderRpcClient,
  data: CheckoutFormData,
): Promise<{ ok: true; order: OrderConfirmation } | { ok: false; error: string }> {
  const { data: result, error } = await client.rpc("create_pending_order", {
    p_idempotency_key: data.idempotencyKey,
    p_contact: {
      name: data.name,
      email: data.email,
      phone: data.phone,
    },
    p_address: {
      line1: data.addressLine1,
      line2: data.addressLine2,
      city: data.city,
      state: data.state,
      pin_code: data.pinCode,
    },
    p_items: data.items.map((item) => ({
      product_id: item.productId,
      variant_id: item.variantId,
      quantity: item.quantity,
    })),
  });

  if (error) {
    return { ok: false, error: error.message || "Could not place your order." };
  }

  const row = result as {
    order_id?: string;
    order_number?: string;
    status?: string;
    subtotal_paise?: number;
    shipping_paise?: number;
    total_paise?: number;
    duplicate?: boolean;
    items?: Array<{
      product_name?: string;
      variant_label?: string;
      sku?: string | null;
      unit_price_paise?: number;
      quantity?: number;
      line_total_paise?: number;
    }>;
  } | null;

  if (!row?.order_id || !row.order_number || typeof row.total_paise !== "number") {
    return { ok: false, error: "Unexpected response while creating your order." };
  }

  const items: OrderConfirmationItem[] = Array.isArray(row.items)
    ? row.items
        .filter((i) => typeof i.product_name === "string" && typeof i.line_total_paise === "number")
        .map((i) => ({
          productName: i.product_name!,
          variantLabel: typeof i.variant_label === "string" ? i.variant_label : "Default",
          sku: typeof i.sku === "string" ? i.sku : null,
          unitPricePaise: typeof i.unit_price_paise === "number" ? i.unit_price_paise : 0,
          quantity: typeof i.quantity === "number" ? i.quantity : 1,
          lineTotalPaise: i.line_total_paise!,
        }))
    : [];

  return {
    ok: true,
    order: {
      orderId: row.order_id,
      orderNumber: row.order_number,
      status: row.status ?? "pending",
      subtotalPaise: row.subtotal_paise ?? 0,
      shippingPaise: row.shipping_paise ?? 0,
      totalPaise: row.total_paise,
      duplicate: Boolean(row.duplicate),
      items,
    },
  };
}
