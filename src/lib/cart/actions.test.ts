import { describe, expect, it } from "vitest";
import { resolveCartAction } from "./actions";

describe("resolveCartAction", () => {
  it("returns invalid without throwing for bad input", async () => {
    expect(await resolveCartAction("not-an-array")).toEqual({ ok: false, error: "invalid" });
    expect(
      await resolveCartAction([{ productId: "prod-01", variantId: "v", quantity: 0 }]),
    ).toEqual({ ok: false, error: "invalid" });
  });

  it("returns resolved summary for valid input", async () => {
    const result = await resolveCartAction([
      { productId: "prod-01", variantId: "var-01-nat-m", quantity: 1 },
    ]);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.summary.itemCount).toBe(1);
      expect(result.summary.subtotalPaise).toBe(69900);
    }
  });
});
