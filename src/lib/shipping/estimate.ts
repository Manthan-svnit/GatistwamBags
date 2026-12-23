import { z } from "zod";
import { defaultDeliveryZone, deliveryZonesByFirstDigit } from "@/config/shipping";

export const pincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit pincode.");

export type DeliveryEstimate =
  | { ok: true; minDays: number; maxDays: number }
  | { ok: false; reason: "invalid" };

export function estimateDelivery(input: string): DeliveryEstimate {
  const parsed = pincodeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: "invalid" };
  }

  const firstDigit = parsed.data[0];
  const zone = deliveryZonesByFirstDigit[firstDigit] ?? defaultDeliveryZone;
  return { ok: true, minDays: zone.minDays, maxDays: zone.maxDays };
}
