import { describe, expect, it } from "vitest";
import { discountPercent, formatINR } from "./money";

describe("formatINR", () => {
  it("formats whole rupees without decimals", () => {
    expect(formatINR(129900)).toBe("₹1,299");
  });

  it("formats rupees with paise to two decimal places", () => {
    expect(formatINR(129950)).toBe("₹1,299.50");
  });

  it("formats using Indian digit grouping", () => {
    expect(formatINR(12345600)).toBe("₹1,23,456");
  });

  it("formats zero", () => {
    expect(formatINR(0)).toBe("₹0");
  });
});

describe("discountPercent", () => {
  it("calculates whole-number discount percentage", () => {
    expect(discountPercent(129900, 199900)).toBe(35);
    expect(discountPercent(75000, 100000)).toBe(25);
  });

  it("returns 0 when mrp is missing", () => {
    expect(discountPercent(129900)).toBe(0);
    expect(discountPercent(129900, null)).toBe(0);
  });

  it("returns 0 when mrp is not greater than price", () => {
    expect(discountPercent(129900, 129900)).toBe(0);
    expect(discountPercent(129900, 99900)).toBe(0);
    expect(discountPercent(129900, 0)).toBe(0);
  });
});
