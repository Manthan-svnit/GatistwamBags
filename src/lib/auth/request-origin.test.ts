import { describe, expect, it } from "vitest";
import { resolveOAuthOrigin } from "./request-origin";

function headersOf(map: Record<string, string>) {
  return {
    get: (name: string) => map[name.toLowerCase()] ?? null,
  };
}

describe("resolveOAuthOrigin", () => {
  it("allows localhost origins in development", () => {
    const origin = resolveOAuthOrigin(
      headersOf({ origin: "http://localhost:3000" }),
      "https://gatistwam.in",
      { allowLocalhost: true },
    );
    expect(origin).toBe("http://localhost:3000");
  });

  it("rejects localhost origins in production and falls back to site URL", () => {
    const origin = resolveOAuthOrigin(
      headersOf({ origin: "http://localhost:9999" }),
      "https://gatistwam.in",
      { allowLocalhost: false },
    );
    expect(origin).toBe("https://gatistwam.in");

    const viaHost = resolveOAuthOrigin(
      headersOf({ host: "localhost:3000" }),
      "https://gatistwam.in",
      { allowLocalhost: false },
    );
    expect(viaHost).toBe("https://gatistwam.in");
  });
});
