import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

const signInWithPassword = vi.fn();
const signInWithOAuth = vi.fn();
const signOut = vi.fn();
const getUser = vi.fn();
const maybeSingle = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("@/lib/seo/site-url", () => ({
  getSiteUrl: () => "https://gatistwam.in",
}));

vi.mock("./supabase-server", () => ({
  createSupabaseRouteClient: async () => ({
    auth: {
      signInWithPassword,
      signInWithOAuth,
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

describe("auth actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs out non-admins with a friendly message when logging in from /account", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-shopper" } }, error: null });
    maybeSingle.mockResolvedValue({ data: null, error: null });

    const { signInWithPasswordAction } = await import("./actions");
    const fd = new FormData();
    fd.set("email", "shopper@example.com");
    fd.set("password", "secret");
    fd.set("next", "/account");

    const result = await signInWithPasswordAction({}, fd);
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(result.error).toMatch(/doesn't have admin access yet/i);
  });

  it("redirects verified admins back to /account after password sign-in", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-owner" } }, error: null });
    maybeSingle.mockResolvedValue({
      data: { user_id: "u-owner", email: "owner@gatistwam.in", role: "owner" },
      error: null,
    });

    const { signInWithPasswordAction } = await import("./actions");
    const fd = new FormData();
    fd.set("email", "owner@gatistwam.in");
    fd.set("password", "secret");
    fd.set("next", "/account");

    await expect(signInWithPasswordAction({}, fd)).rejects.toThrow("NEXT_REDIRECT:/account");
    expect(signOut).not.toHaveBeenCalled();
  });

  it("sends Google OAuth callback errors back to /account when next=/account", async () => {
    signInWithOAuth.mockResolvedValue({ data: { url: null }, error: { message: "fail" } });

    const { signInWithGoogleAction } = await import("./actions");
    const fd = new FormData();
    fd.set("next", "/account");

    await expect(signInWithGoogleAction(fd)).rejects.toThrow(
      "NEXT_REDIRECT:/account?error=oauth_failed",
    );
  });

  it("redirects signOutAction to /account when requested and defaults to /admin/login", async () => {
    const { signOutAction } = await import("./actions");

    const fdAccount = new FormData();
    fdAccount.set("next", "/account");
    await expect(signOutAction(fdAccount)).rejects.toThrow("NEXT_REDIRECT:/account");

    await expect(signOutAction()).rejects.toThrow("NEXT_REDIRECT:/admin/login");
    expect(signOut).toHaveBeenCalledTimes(2);
  });
});
