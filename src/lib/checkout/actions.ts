"use server";

import { headers } from "next/headers";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import { sendOrderEmails } from "@/lib/email/resend";
import { getTurnstileSecretKey, readCatalogSource } from "@/lib/server-env";
import {
  checkoutFormSchema,
  createPendingOrderViaRpc,
  isCheckoutEnabled,
  type OrderConfirmation,
  type OrderRpcClient,
} from "./orders";
import { verifyTurnstileToken } from "./turnstile";

export interface PlaceOrderResult {
  ok: boolean;
  code?: "UNAUTHENTICATED";
  order?: OrderConfirmation;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function placePendingOrderAction(rawInput: unknown): Promise<PlaceOrderResult> {
  if (!isCheckoutEnabled()) {
    return {
      ok: false,
      error: "Checkout is currently unavailable. Please contact us to place an order.",
    };
  }

  if (readCatalogSource() !== "supabase") {
    return {
      ok: false,
      error: "Checkout requires Supabase catalog mode to verify live prices and shipping.",
    };
  }

  // Require an authenticated session BEFORE validating Turnstile or creating an order.
  const supabase = await createSupabaseRouteClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      error: "You have to sign in first to place an order.",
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

  // Enforce Cloudflare Turnstile before creating an order or sending emails.
  // In production, fail closed if CHECKOUT_ENABLED="true" without a Turnstile secret.
  const turnstileSecret = getTurnstileSecretKey();
  if (turnstileSecret) {
    const headerStore = await headers();
    const remoteIp =
      headerStore.get("cf-connecting-ip") ??
      headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      null;
    const verification = await verifyTurnstileToken({
      token: parsed.data.turnstileToken,
      secretKey: turnstileSecret,
      remoteIp,
    });
    if (!verification.ok) {
      return { ok: false, error: verification.error ?? "Verification failed." };
    }
  } else if (process.env.NODE_ENV === "production") {
    console.error("TURNSTILE_SECRET_KEY is missing while CHECKOUT_ENABLED=true in production.");
    return {
      ok: false,
      error: "Checkout verification is not configured. Please contact us to place your order.",
    };
  }

  const result = await createPendingOrderViaRpc(
    supabase as unknown as OrderRpcClient,
    parsed.data,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  // Send emails ONLY for newly created orders (never on duplicate resubmit).
  // Failures are logged and swallowed so email issues never fail an order.
  if (!result.order.duplicate) {
    try {
      await sendOrderEmails({
        orderId: result.order.orderId,
        orderNumber: result.order.orderNumber,
        contactName: parsed.data.name,
        contactEmail: parsed.data.email,
        contactPhone: parsed.data.phone,
        addressLine1: parsed.data.addressLine1,
        addressLine2: parsed.data.addressLine2,
        city: parsed.data.city,
        state: parsed.data.state,
        pinCode: parsed.data.pinCode,
        subtotalPaise: result.order.subtotalPaise,
        shippingPaise: result.order.shippingPaise,
        totalPaise: result.order.totalPaise,
        items: result.order.items ?? [],
      });
    } catch (err) {
      console.error(
        "Unexpected error while sending order emails:",
        err instanceof Error ? err.message : "unknown error",
      );
    }
  }

  return { ok: true, order: result.order };
}
