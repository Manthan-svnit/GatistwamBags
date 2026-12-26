import { describe, expect, it, vi } from "vitest";
import { verifyTurnstileToken } from "./turnstile";

describe("verifyTurnstileToken", () => {
  it("rejects empty or missing tokens without calling Cloudflare", async () => {
    const fetchSpy = vi.fn();
    const res = await verifyTurnstileToken({
      token: "  ",
      secretKey: "secret",
      fetchImpl: fetchSpy as unknown as typeof fetch,
    });
    expect(res.ok).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("verifies valid tokens and rejects failed or errored responses", async () => {
    const okFetch = vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    expect(
      await verifyTurnstileToken({
        token: "tok-ok",
        secretKey: "secret",
        remoteIp: "203.0.113.5",
        fetchImpl: okFetch as unknown as typeof fetch,
      }),
    ).toEqual({ ok: true });

    const badFetch = vi.fn(async () => new Response(JSON.stringify({ success: false }), { status: 200 }));
    expect(
      (
        await verifyTurnstileToken({
          token: "tok-bad",
          secretKey: "secret",
          fetchImpl: badFetch as unknown as typeof fetch,
        })
      ).ok,
    ).toBe(false);

    const netFetch = vi.fn(async () => {
      throw new Error("timeout");
    });
    expect(
      (
        await verifyTurnstileToken({
          token: "tok-err",
          secretKey: "secret",
          fetchImpl: netFetch as unknown as typeof fetch,
        })
      ).ok,
    ).toBe(false);
  });
});
