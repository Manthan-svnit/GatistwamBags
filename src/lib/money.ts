export function formatINR(paise: number): string {
  const roundedPaise = Math.round(paise);
  const hasPaise = roundedPaise % 100 !== 0;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(roundedPaise / 100);
}

export function discountPercent(pricePaise: number, mrpPaise?: number | null): number {
  if (mrpPaise == null || mrpPaise <= 0 || mrpPaise <= pricePaise) {
    return 0;
  }

  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}
