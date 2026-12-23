import { describe, expect, it } from "vitest";
import { resolveWishlistAction } from "./actions";

describe("resolveWishlistAction", () => {
  it("returns invalid for bad input without throwing", async () => {
    expect(await resolveWishlistAction("bad")).toEqual({ ok: false, error: "invalid" });
    expect(await resolveWishlistAction([""])).toEqual({ ok: false, error: "invalid" });
  });

  it("returns products in input order and omits unknown ids", async () => {
    const result = await resolveWishlistAction(["prod-07", "missing-id", "prod-01"]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.products.map((p) => p.id)).toEqual(["prod-07", "prod-01"]);
    }
  });
});
