import { describe, expect, it } from "vitest";
import { isPlaceholder } from "./placeholders";

describe("isPlaceholder", () => {
  it("returns true for undefined, empty, whitespace, or TODO(client) strings", () => {
    expect(isPlaceholder(undefined)).toBe(true);
    expect(isPlaceholder("")).toBe(true);
    expect(isPlaceholder("   ")).toBe(true);
    expect(isPlaceholder("TODO(client): email")).toBe(true);
  });

  it("returns false for real values", () => {
    expect(isPlaceholder("hello@gatistwam.in")).toBe(false);
    expect(isPlaceholder("+91 98765 43210")).toBe(false);
  });
});
