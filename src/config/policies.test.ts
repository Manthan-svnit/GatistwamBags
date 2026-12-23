import { describe, expect, it } from "vitest";
import { policies, policySlugs } from "./policies";

describe("policies config", () => {
  it("includes all four required policies with valid unique section ids and >= 8 sections each", () => {
    expect([...policySlugs].sort()).toEqual(["privacy", "returns", "shipping", "terms"]);
    expect(policies).toHaveLength(4);

    for (const policy of policies) {
      expect(policy.sections.length).toBeGreaterThanOrEqual(8);
      const ids = policy.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const section of policy.sections) {
        expect(section.id.length).toBeGreaterThan(0);
        expect(section.heading.length).toBeGreaterThan(0);
      }
    }
  });
});
