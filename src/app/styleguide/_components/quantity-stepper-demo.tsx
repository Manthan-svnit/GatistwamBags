"use client";

import * as React from "react";
import { QuantityStepper } from "@/components/ui/quantity-stepper";

export function QuantityStepperDemo() {
  const [quantity, setQuantity] = React.useState(1);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <QuantityStepper value={quantity} onChange={setQuantity} min={1} max={5} />
      <p className="text-sm text-muted-foreground">
        Current value: <span className="font-semibold text-foreground">{quantity}</span> (min 1, max
        5)
      </p>
    </div>
  );
}
