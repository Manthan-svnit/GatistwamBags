import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "./safe-redirect";

describe("getSafeRedirectPath", () => {
  it("allows internal paths", () => {
    expect(getSafeRedirectPath("/admin")).toBe("/admin");
    expect(getSafeRedirectPath("/admin/products?tab=draft#top")).toBe(
      "/admin/products?tab=draft#top",
    );
  });

  it.each([
    undefined,
    null,
    "",
    "   ",
    "https://evil.com",
    "http://evil.com/admin",
    "//evil.com",
    "//evil.com/admin",
    "/\\evil.com",
    "\\/evil.com",
    "/admin\r\nSet-Cookie: x=1",
    "/admin/login",
    "/admin/login?next=/admin",
    "/auth/callback?code=123",
    "relative/path",
  ])("rejects unsafe or looping target %j and falls back to /admin", (value) => {
    expect(getSafeRedirectPath(value, "/admin")).toBe("/admin");
  });
});
