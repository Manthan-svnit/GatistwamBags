import { describe, expect, it } from "vitest";
import { faqGroups } from "./faq";

describe("faq config", () => {
  it("has unique group ids, unique question ids, and at least 3 items per group", () => {
    const groupIds = faqGroups.map((g) => g.id);
    expect(new Set(groupIds).size).toBe(groupIds.length);

    const questionIds: string[] = [];
    for (const group of faqGroups) {
      expect(group.items.length).toBeGreaterThanOrEqual(3);
      for (const item of group.items) {
        questionIds.push(item.id);
      }
    }
    expect(new Set(questionIds).size).toBe(questionIds.length);
  });
});
