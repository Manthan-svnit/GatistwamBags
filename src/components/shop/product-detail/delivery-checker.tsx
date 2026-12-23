"use client";

import * as React from "react";
import { Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { estimateDelivery } from "@/lib/shipping/estimate";

type CheckState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; pincode: string; minDays: number; maxDays: number };

export function DeliveryChecker() {
  const inputId = React.useId();
  const [pincode, setPincode] = React.useState("");
  const [result, setResult] = React.useState<CheckState>({ status: "idle" });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = pincode.trim();
    const estimate = estimateDelivery(trimmed);

    if (!estimate.ok) {
      setResult({ status: "error", message: "Enter a valid 6-digit pincode." });
      return;
    }

    setResult({
      status: "success",
      pincode: trimmed,
      minDays: estimate.minDays,
      maxDays: estimate.maxDays,
    });
  };

  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-4">
      <form onSubmit={handleSubmit} noValidate className="space-y-2">
        <Label htmlFor={inputId} className="flex items-center gap-2 text-sm font-semibold">
          <Truck className="size-4 text-primary" aria-hidden="true" />
          <span>Delivery pincode</span>
        </Label>
        <div className="flex gap-2">
          <Input
            id={inputId}
            type="text"
            inputMode="numeric"
            maxLength={6}
            autoComplete="postal-code"
            placeholder="Enter 6-digit pincode"
            value={pincode}
            aria-invalid={result.status === "error" ? true : undefined}
            onChange={(event) => setPincode(event.target.value.replace(/[^\d]/g, ""))}
            className="flex-1"
          />
          <Button type="submit" variant="outline">
            Check
          </Button>
        </div>
      </form>

      <div aria-live="polite" className="min-h-5">
        {result.status === "error" && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {result.message}
          </p>
        )}
        {result.status === "success" && (
          <div className="space-y-0.5 text-xs">
            <p className="font-medium text-foreground">
              Estimated delivery in {result.minDays} to {result.maxDays} working days to{" "}
              {result.pincode}.
            </p>
            <p className="text-muted-foreground">
              Estimate only; final delivery time is confirmed at checkout.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
