"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Info, ShoppingBag, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { freeShippingThresholdPaise } from "@/config/shop";
import { INDIAN_STATES } from "@/lib/auth/profile";
import { useCartItems, useCartSummary } from "@/lib/cart/hooks";
import { clear as clearCart } from "@/lib/cart/store";
import { placePendingOrderAction } from "@/lib/checkout/actions";
import { calculateShippingPaise, type OrderConfirmation } from "@/lib/checkout/orders";
import { formatINR } from "@/lib/money";
import { estimateDelivery } from "@/lib/shipping/estimate";
import { TurnstileWidget } from "./turnstile-widget";

export interface CheckoutPrefill {
  name: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface CheckoutClientProps {
  prefill: CheckoutPrefill;
  shippingFeePaise: number | null;
  checkoutEnabled: boolean;
  isSupabaseMode: boolean;
  isSignedIn: boolean;
  turnstileSiteKey?: string | null;
}

const selectClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `gtw-fallback-${Date.now()}`;
}

export function CheckoutClient({
  prefill,
  shippingFeePaise,
  checkoutEnabled,
  isSupabaseMode,
  isSignedIn,
  turnstileSiteKey = null,
}: CheckoutClientProps) {
  const items = useCartItems();
  const { summary, isLoading, error: cartError, retry } = useCartSummary();
  const [isPending, startTransition] = React.useTransition();

  const idempotencyKeyRef = React.useRef<string>("");
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [turnstileResetSignal, setTurnstileResetSignal] = React.useState(0);
  const [name, setName] = React.useState(prefill.name);
  const [email, setEmail] = React.useState(prefill.email);
  const [phone, setPhone] = React.useState(prefill.phone);
  const [addressLine1, setAddressLine1] = React.useState(prefill.addressLine1);
  const [addressLine2, setAddressLine2] = React.useState(prefill.addressLine2);
  const [city, setCity] = React.useState(prefill.city);
  const [stateName, setStateName] = React.useState(prefill.state);
  const [pinCode, setPinCode] = React.useState(prefill.pinCode);

  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = React.useState<OrderConfirmation | null>(null);

  const deliveryEstimate = pinCode.length === 6 ? estimateDelivery(pinCode) : null;
  const computedShipping = calculateShippingPaise(summary.subtotalPaise, shippingFeePaise);
  const shippingMissing =
    summary.subtotalPaise > 0 &&
    summary.subtotalPaise < freeShippingThresholdPaise &&
    computedShipping === null;
  const totalPaise =
    computedShipping !== null ? summary.subtotalPaise + computedShipping : null;

  const handleTurnstileToken = React.useCallback((token: string) => setTurnstileToken(token), []);
  const handleTurnstileClear = React.useCallback(() => setTurnstileToken(""), []);

  const canPlaceOrder =
    checkoutEnabled &&
    isSupabaseMode &&
    summary.canCheckout &&
    !shippingMissing &&
    (!turnstileSiteKey || turnstileToken.length > 0) &&
    !isPending;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canPlaceOrder) return;

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    setFormError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await placePendingOrderAction({
        idempotencyKey: idempotencyKeyRef.current,
        name,
        email,
        phone,
        addressLine1,
        addressLine2,
        city,
        state: stateName,
        pinCode,
        ...(turnstileToken ? { turnstileToken } : {}),
        items: summary.lines
          .filter((line) => line.status === "ok")
          .map((line) => ({
            productId: line.productId,
            variantId: line.variantId,
            quantity: line.quantity,
          })),
      });

      if (!result.ok || !result.order) {
        setFormError(result.error ?? "Could not place your order. Please try again.");
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        if (turnstileSiteKey) {
          setTurnstileToken("");
          setTurnstileResetSignal((count) => count + 1);
        }
        return;
      }

      setConfirmedOrder(result.order);
      clearCart();
    });
  };

  if (confirmedOrder) {
    return (
      <section
        role="status"
        className="mx-auto max-w-lg space-y-6 rounded-lg border border-border bg-card p-6 text-center shadow-sm sm:p-8"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-success">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h2 className="font-heading text-2xl font-bold text-primary">
            Order request received
          </h2>
          <p className="text-sm text-muted-foreground">
            Order number:{" "}
            <span className="font-mono font-semibold text-foreground">
              {confirmedOrder.orderNumber}
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            We will contact you shortly to confirm your order and arrange payment. No money has been
            charged yet.
          </p>
        </div>

        <dl className="space-y-2 rounded-md border border-border bg-background p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="font-medium tabular-nums">{formatINR(confirmedOrder.subtotalPaise)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="font-medium tabular-nums">
              {confirmedOrder.shippingPaise === 0
                ? "Free"
                : formatINR(confirmedOrder.shippingPaise)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-primary">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatINR(confirmedOrder.totalPaise)}</dd>
          </div>
        </dl>

        <Button asChild className="w-full sm:w-auto">
          <Link href="/collections/all">Continue shopping</Link>
        </Button>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-6" />}
        title="Your cart is empty"
        description="Add handmade bags to your cart before checking out."
        action={
          <Button asChild>
            <Link href="/collections/all">Start shopping</Link>
          </Button>
        }
      />
    );
  }

  if (isLoading && summary.lines.length === 0) {
    return (
      <div aria-hidden="true" className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-96 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    );
  }

  if (cartError && summary.lines.length === 0) {
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 bg-card p-6 text-center">
        <p className="text-sm font-medium text-destructive">{cartError}</p>
        <Button type="button" variant="outline" onClick={retry}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div
        role="status"
        className="flex items-start gap-3 rounded-lg border border-warning bg-secondary p-4 text-sm text-foreground"
      >
        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">How ordering works</p>
          <p className="text-muted-foreground">
            {checkoutEnabled
              ? "After you place your order, our team will contact you to confirm the order and arrange payment."
              : "Checkout is currently disabled on the live site. Once enabled, our team will contact you to confirm your order and arrange payment."}
          </p>
        </div>
      </div>

      {!isSignedIn && (
        <p className="text-sm text-muted-foreground">
          Checking out as a guest.{" "}
          <Link
            href="/account"
            className="font-medium text-primary underline underline-offset-4 hover:text-brand"
          >
            Sign in
          </Link>{" "}
          to prefill your saved address.
        </p>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
            >
              {formError}
            </div>
          )}

          <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6">
            <h2 className="font-heading text-lg font-semibold text-primary">Contact details</h2>

            <FormField label="Full name" htmlFor="chk-name" error={fieldErrors.name}>
              {(props) => (
                <Input
                  {...props}
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aditi Rao"
                />
              )}
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Email address" htmlFor="chk-email" error={fieldErrors.email}>
                {(props) => (
                  <Input
                    {...props}
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                )}
              </FormField>

              <FormField
                label="Mobile number"
                htmlFor="chk-phone"
                hint="10-digit Indian mobile number."
                error={fieldErrors.phone}
              >
                {(props) => (
                  <Input
                    {...props}
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98765 43210"
                  />
                )}
              </FormField>
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6">
            <h2 className="font-heading text-lg font-semibold text-primary">Delivery address</h2>

            <FormField
              label="Address line 1"
              htmlFor="chk-addr1"
              error={fieldErrors.addressLine1}
            >
              {(props) => (
                <Input
                  {...props}
                  required
                  autoComplete="address-line1"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="House / flat no., building, street"
                />
              )}
            </FormField>

            <FormField
              label="Address line 2 (optional)"
              htmlFor="chk-addr2"
              error={fieldErrors.addressLine2}
            >
              {(props) => (
                <Input
                  {...props}
                  autoComplete="address-line2"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  placeholder="Area, landmark"
                />
              )}
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="City" htmlFor="chk-city" error={fieldErrors.city}>
                {(props) => (
                  <Input
                    {...props}
                    required
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                )}
              </FormField>

              <FormField
                label="PIN code"
                htmlFor="chk-pin"
                hint="6-digit Indian PIN code."
                error={fieldErrors.pinCode}
              >
                {(props) => (
                  <Input
                    {...props}
                    required
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="postal-code"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="380001"
                  />
                )}
              </FormField>
            </div>

            {deliveryEstimate && (
              <div className="flex items-center gap-2 text-xs">
                <Truck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {deliveryEstimate.ok ? (
                  <span className="text-foreground">
                    Estimated delivery in {deliveryEstimate.minDays}–{deliveryEstimate.maxDays}{" "}
                    working days.
                  </span>
                ) : (
                  <span className="text-destructive">Enter a valid 6-digit pincode.</span>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="chk-state">State / Union Territory</Label>
              <select
                id="chk-state"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className={selectClassName}
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {fieldErrors.state && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.state}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Order summary */}
        <aside className="space-y-4 self-start rounded-lg border border-border bg-card p-4 sm:p-6 lg:sticky lg:top-24">
          <h2 className="font-heading text-lg font-semibold text-primary">Order summary</h2>

          <ul className="divide-y divide-border text-sm">
            {summary.lines.map((line) => (
              <li
                key={`${line.productId}-${line.variantId}`}
                className="flex items-start justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{line.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {line.variantLabel} × {line.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-medium tabular-nums">
                  {formatINR(line.unitPricePaise * line.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="font-semibold tabular-nums">{formatINR(summary.subtotalPaise)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd className="font-semibold tabular-nums">
                {computedShipping === 0
                  ? "Free"
                  : computedShipping !== null
                    ? formatINR(computedShipping)
                    : "Not configured"}
              </dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-primary">
              <dt>Total</dt>
              <dd className="tabular-nums">
                {totalPaise !== null ? formatINR(totalPaise) : "—"}
              </dd>
            </div>
          </dl>

          {shippingMissing && (
            <p role="alert" className="text-xs font-medium text-destructive">
              Shipping fee has not been configured yet for orders under ₹999. Checkout is blocked
              until the store sets a shipping fee.
            </p>
          )}

          {!isSupabaseMode && (
            <p className="text-xs text-muted-foreground">
              Order submission requires Supabase catalog mode.
            </p>
          )}

          {turnstileSiteKey && checkoutEnabled && (
            <TurnstileWidget
              siteKey={turnstileSiteKey}
              onToken={handleTurnstileToken}
              onClear={handleTurnstileClear}
              resetSignal={turnstileResetSignal}
            />
          )}

          <Button type="submit" size="lg" className="w-full" loading={isPending} disabled={!canPlaceOrder}>
            {checkoutEnabled ? "Place order" : "Checkout unavailable"}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Final prices and shipping are verified on the server.
          </p>
        </aside>
      </form>
    </div>
  );
}
