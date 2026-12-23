import { describe, expect, it } from "vitest";
import { estimateDelivery } from "./estimate";

describe("estimateDelivery", () => {
  it("returns home region estimate for pincodes starting with 3", () => {
    expect(estimateDelivery("395007")).toEqual({ ok: true, minDays: 2, maxDays: 4 });
  });

  it("returns 4 to 7 days for pincodes starting with 1, 2, or 4", () => {
    expect(estimateDelivery("110001")).toEqual({ ok: true, minDays: 4, maxDays: 7 });
    expect(estimateDelivery("226001")).toEqual({ ok: true, minDays: 4, maxDays: 7 });
    expect(estimateDelivery("400001")).toEqual({ ok: true, minDays: 4, maxDays: 7 });
  });

  it("returns 5 to 9 days for all other valid first digits", () => {
    for (const prefix of ["5", "6", "7", "8", "9"]) {
      expect(estimateDelivery(`${prefix}00001`)).toEqual({ ok: true, minDays: 5, maxDays: 9 });
    }
  });

  it("trims whitespace around valid pincodes", () => {
    expect(estimateDelivery("  395007  ")).toEqual({ ok: true, minDays: 2, maxDays: 4 });
  });

  it("rejects invalid pincodes", () => {
    expect(estimateDelivery("")).toEqual({ ok: false, reason: "invalid" });
    expect(estimateDelivery("012345")).toEqual({ ok: false, reason: "invalid" });
    expect(estimateDelivery("12345")).toEqual({ ok: false, reason: "invalid" });
    expect(estimateDelivery("1234567")).toEqual({ ok: false, reason: "invalid" });
    expect(estimateDelivery("39A007")).toEqual({ ok: false, reason: "invalid" });
  });
});
