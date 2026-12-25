"use server";

import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import { readCatalogSource } from "@/lib/server-env";
import {
  checkoutFormSchema,
  createPendingOrderViaRpc,
  isCheckoutEnabled,
  type OrderConfirmation,
  type OrderRpcClient,
} from "./orders";

export interface PlaceOrderResult {
  ok: boolean;
  order?: OrderConfirmation;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function placePendingOrderAction(rawInput: unknown): Promise<PlaceOrderResult> {
  if (!isCheckoutEnabled()) {
    return {
      ok: false,
      error: "Checkout and payment are coming soon. Orders cannot be placed right now.",
    };
  }

  if (readCatalogSource() !== "supabase") {
    return {
      ok: false,
      error: "Checkout requires Supabase catalog mode to verify live prices and shipping.",
    };
  }

  const parsed = checkoutFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your checkout details.",
      fieldErrors,
    };
  }

  const supabase = await createSupabaseRouteClient();
  const result = await createPendingOrderViaRpc(
    supabase as unknown as OrderRpcClient,
    parsed.data,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return { ok: true, order: result.order };
}
