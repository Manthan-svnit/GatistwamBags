// TODO(client): confirm real delivery times and areas; replace with courier rules in Phase 4.

export interface DeliveryZone {
  minDays: number;
  maxDays: number;
  label: string;
}

export const defaultDeliveryZone: DeliveryZone = {
  minDays: 5,
  maxDays: 9,
  label: "Rest of India",
};

// TODO(client): confirm zone mapping keyed by the first digit of the Indian pincode.
export const deliveryZonesByFirstDigit: Record<string, DeliveryZone> = {
  "3": { minDays: 2, maxDays: 4, label: "Home region" },
  "1": { minDays: 4, maxDays: 7, label: "North & West metros" },
  "2": { minDays: 4, maxDays: 7, label: "North region" },
  "4": { minDays: 4, maxDays: 7, label: "West region" },
};
