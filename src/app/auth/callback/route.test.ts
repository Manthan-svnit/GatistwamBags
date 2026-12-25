import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGetMock = vi.fn<(name: string) => { value: string } | undefined>(() => undefined);

const exchangeCodeForSession = vi.fn();
const signOut = vi.fn();
const getUser = vi.fn();
const maybeSingle = vi.fn();

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => cookieGetMock(name) }),
}));

vi.mock("@/lib/auth/supabase-server", () => ({
  createSupabaseRouteClient: async () => ({
    auth: {
      exchangeCodeForSession,
      signOut,
      getUser,
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle,
        }),
      }),
    }),
  }),
}));

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to login with error when code is missing", async () => {
    const { GET } = await import("./route");
    const response = await GET(new Request("https://gatistwam.in/auth/callback"));
    expect(response.headers.get("location")).toBe(
      "https://gatistwam.in/admin/login?error=oauth_failed",
    );
  });

  it("signs out and rejects non-admin users after OAuth exchange", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-non-admin" } }, error: null });
    maybeSingle.mockResolvedValue({ data: null, error: null });

    const { GET } = await import("./route");
    const response = await GET(new Request("https://gatistwam.in/auth/callback?code=abc"));

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(response.headers.get("location")).toBe(
      "https://gatistwam.in/admin/login?error=not_authorized",
    );
  });

  it("sanitizes open redirects and sends verified admins to /admin", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-admin" } }, error: null });
    maybeSingle.mockResolvedValue({
      data: { user_id: "u-admin", email: "admin@gatistwam.in", role: "owner" },
      error: null,
    });

    const { GET } = await import("./route");
    const response = await GET(
      new Request("https://gatistwam.in/auth/callback?code=abc&next=https://evil.com/steal"),
    );

    expect(signOut).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://gatistwam.in/admin");
  });

  it("returns /account login errors back to /account", async () => {
    const { GET } = await import("./route");
    const missingCodeRes = await GET(
      new Request("https://gatistwam.in/auth/callback?next=/account"),
    );
    expect(missingCodeRes.headers.get("location")).toBe(
      "https://gatistwam.in/account?error=oauth_failed",
    );

    exchangeCodeForSession.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-non-admin" } }, error: null });
    maybeSingle.mockResolvedValue({ data: null, error: null });

    const forbiddenRes = await GET(
      new Request("https://gatistwam.in/auth/callback?code=abc&next=/account"),
    );
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(forbiddenRes.headers.get("location")).toBe(
      "https://gatistwam.in/account?error=not_authorized",
    );
  });

  it("redirects verified admins back to /account when next=/account", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-admin" } }, error: null });
    maybeSingle.mockResolvedValue({
      data: { user_id: "u-admin", email: "owner@gatistwam.in", role: "owner" },
      error: null,
    });

    const { GET } = await import("./route");
    const response = await GET(
      new Request("https://gatistwam.in/auth/callback?code=abc&next=/account"),
    );
    expect(signOut).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://gatistwam.in/account");
  });

  it("reads next destination from gtw_auth_next cookie, clears it, and surfaces OAuth errors", async () => {
    cookieGetMock.mockImplementation((name) =>
      name === "gtw_auth_next" ? { value: "/account" } : undefined,
    );
    exchangeCodeForSession.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-admin" } }, error: null });
    maybeSingle.mockResolvedValue({
      data: { user_id: "u-admin", email: "owner@gatistwam.in", role: "owner" },
      error: null,
    });

    const { GET } = await import("./route");
    const okRes = await GET(new Request("http://localhost:3000/auth/callback?code=abc"));
    expect(okRes.headers.get("location")).toBe("http://localhost:3000/account");
    expect(okRes.headers.get("set-cookie")).toContain("gtw_auth_next=;");

    const deniedRes = await GET(
      new Request("http://localhost:3000/auth/callback?error=access_denied"),
    );
    expect(deniedRes.headers.get("location")).toBe(
      "http://localhost:3000/account?error=access_denied",
    );

    exchangeCodeForSession.mockResolvedValue({ error: { message: "pkce verifier missing" } });
    const exchangeFailRes = await GET(new Request("http://localhost:3000/auth/callback?code=bad"));
    expect(exchangeFailRes.headers.get("location")).toBe(
      "http://localhost:3000/account?error=exchange_failed",
    );
  });
});
