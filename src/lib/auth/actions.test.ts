import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

const cookieSetMock = vi.fn();
const headerGetMock = vi.fn<(name: string) => string | null>(() => null);

const signInWithPassword = vi.fn();
const signUp = vi.fn();
const resetPasswordForEmail = vi.fn();
const updateUser = vi.fn();
const signInWithOAuth = vi.fn();
const verifyOtp = vi.fn();
const signOut = vi.fn();
const getUser = vi.fn();
const maybeSingle = vi.fn();

vi.mock("next/headers", () => ({
  headers: async () => ({ get: (name: string) => headerGetMock(name) }),
  cookies: async () => ({ set: cookieSetMock, get: () => undefined }),
}));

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
      signUp,
      resetPasswordForEmail,
      updateUser,
      signInWithOAuth,
      verifyOtp,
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
    headerGetMock.mockReturnValue(null);
  });

  it("keeps customers signed in when logging in via /account", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-shopper" } }, error: null });
    maybeSingle.mockResolvedValue({ data: null, error: null });

    const { signInWithPasswordAction } = await import("./actions");
    const fd = new FormData();
    fd.set("email", "shopper@example.com");
    fd.set("password", "secret");
    fd.set("next", "/account");

    await expect(signInWithPasswordAction({}, fd)).rejects.toThrow("NEXT_REDIRECT:/account");
    expect(signOut).not.toHaveBeenCalled();
  });

  it("does not sign out non-admins when denied access to /admin", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: "u-shopper" } }, error: null });
    maybeSingle.mockResolvedValue({ data: null, error: null });

    const { signInWithPasswordAction } = await import("./actions");
    const fd = new FormData();
    fd.set("email", "shopper@example.com");
    fd.set("password", "secret");
    fd.set("next", "/admin");

    const result = await signInWithPasswordAction({}, fd);
    expect(signOut).not.toHaveBeenCalled();
    expect(result.error).toMatch(/does not have admin access/i);
  });

  it("creates a customer account and prompts for email confirmation", async () => {
    headerGetMock.mockImplementation((name) =>
      name === "origin" ? "http://localhost:3000" : null,
    );
    signUp.mockResolvedValue({ data: { user: { id: "u-new" }, session: null }, error: null });

    const { signUpCustomerAction } = await import("./actions");
    const fd = new FormData();
    fd.set("fullName", "Aditi Rao");
    fd.set("email", "aditi@example.com");
    fd.set("password", "strongpass123");

    const result = await signUpCustomerAction({}, fd);
    expect(result.success).toMatch(/check your email/i);
    expect(signUp).toHaveBeenCalledWith({
      email: "aditi@example.com",
      password: "strongpass123",
      options: {
        data: { full_name: "Aditi Rao" },
        emailRedirectTo: "http://localhost:3000/auth/callback",
      },
    });
  });

  it("sends password reset link with non-enumerating message and validates matching passwords", async () => {
    headerGetMock.mockImplementation((name) =>
      name === "origin" ? "http://localhost:3000" : null,
    );
    resetPasswordForEmail.mockResolvedValue({ error: null });

    const { requestPasswordResetAction, updatePasswordAction } = await import("./actions");
    const forgotFd = new FormData();
    forgotFd.set("email", "aditi@example.com");
    const forgotRes = await requestPasswordResetAction({}, forgotFd);
    expect(forgotRes.success).toMatch(/if an account exists/i);
    expect(cookieSetMock).toHaveBeenCalledWith(
      "gtw_auth_next",
      "/account/reset-password",
      expect.objectContaining({ path: "/auth/callback", secure: false }),
    );

    const mismatchFd = new FormData();
    mismatchFd.set("password", "password123");
    mismatchFd.set("confirmPassword", "different123");
    expect((await updatePasswordAction({}, mismatchFd)).error).toMatch(/do not match/i);

    getUser.mockResolvedValue({ data: { user: { id: "u-1" } }, error: null });
    updateUser.mockResolvedValue({ error: null });
    const matchFd = new FormData();
    matchFd.set("password", "password123");
    matchFd.set("confirmPassword", "password123");
    await expect(updatePasswordAction({}, matchFd)).rejects.toThrow(
      "NEXT_REDIRECT:/account?message=password_updated",
    );
  });

  it("uses localhost origin with clean /auth/callback and cookie when initiated locally", async () => {
    headerGetMock.mockImplementation((name) =>
      name === "origin" ? "http://localhost:3000" : null,
    );
    signInWithOAuth.mockResolvedValue({
      data: { url: "https://example.supabase.co/auth/v1/authorize" },
      error: null,
    });

    const { signInWithGoogleAction } = await import("./actions");
    const fd = new FormData();
    fd.set("next", "/account");

    await expect(signInWithGoogleAction(fd)).rejects.toThrow(
      "NEXT_REDIRECT:https://example.supabase.co/auth/v1/authorize",
    );
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "http://localhost:3000/auth/callback" },
    });
    expect(cookieSetMock).toHaveBeenCalledWith(
      "gtw_auth_next",
      "/account",
      expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/auth/callback", secure: false }),
    );
  });

  it("falls back to NEXT_PUBLIC_SITE_URL when origin header is untrusted", async () => {
    headerGetMock.mockImplementation((name) =>
      name === "origin" ? "https://evil.com" : null,
    );
    signInWithOAuth.mockResolvedValue({
      data: { url: "https://example.supabase.co/auth/v1/authorize" },
      error: null,
    });

    const { signInWithGoogleAction } = await import("./actions");
    const fd = new FormData();
    fd.set("next", "/admin");

    await expect(signInWithGoogleAction(fd)).rejects.toThrow(
      "NEXT_REDIRECT:https://example.supabase.co/auth/v1/authorize",
    );
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "https://gatistwam.in/auth/callback" },
    });
    expect(cookieSetMock).toHaveBeenCalledWith(
      "gtw_auth_next",
      "/admin",
      expect.objectContaining({ secure: true }),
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

  it("verifies OTP via POST for cross-device signup and recovery links", async () => {
    const { confirmEmailOtpAction } = await import("./actions");

    verifyOtp.mockResolvedValueOnce({ error: null });
    const recoveryFd = new FormData();
    recoveryFd.set("token_hash", "hash_rec_1");
    recoveryFd.set("type", "recovery");
    await expect(confirmEmailOtpAction({}, recoveryFd)).rejects.toThrow(
      "NEXT_REDIRECT:/account/reset-password",
    );
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "hash_rec_1", type: "recovery" });

    verifyOtp.mockResolvedValueOnce({ error: null });
    const signupFd = new FormData();
    signupFd.set("token_hash", "hash_up_1");
    signupFd.set("type", "signup");
    await expect(confirmEmailOtpAction({}, signupFd)).rejects.toThrow(
      "NEXT_REDIRECT:/account?message=email_confirmed",
    );

    verifyOtp.mockResolvedValueOnce({ error: { message: "Token expired" } });
    const expiredFd = new FormData();
    expiredFd.set("token_hash", "hash_bad");
    expiredFd.set("type", "recovery");
    const res = await confirmEmailOtpAction({}, expiredFd);
    expect(res.error).toMatch(/invalid or has expired/i);
  });

  it("preserves safe next=/checkout across signup confirmation and blocks /admin for signup", async () => {
    headerGetMock.mockImplementation((name) =>
      name === "origin" ? "http://localhost:3000" : null,
    );
    signUp.mockResolvedValueOnce({ data: { user: { id: "u-new" }, session: null }, error: null });

    const { confirmEmailOtpAction, signUpCustomerAction } = await import("./actions");
    const fd = new FormData();
    fd.set("fullName", "Aditi Rao");
    fd.set("email", "aditi@example.com");
    fd.set("password", "strongpass123");
    fd.set("next", "/checkout");
    await signUpCustomerAction({}, fd);

    expect(signUp).toHaveBeenCalledWith({
      email: "aditi@example.com",
      password: "strongpass123",
      options: {
        data: { full_name: "Aditi Rao", post_confirm_next: "/checkout" },
        emailRedirectTo: "http://localhost:3000/auth/callback",
      },
    });
    expect(cookieSetMock).toHaveBeenCalledWith(
      "gtw_auth_next",
      "/checkout",
      expect.objectContaining({ path: "/" }),
    );

    verifyOtp.mockResolvedValueOnce({
      data: { user: { user_metadata: { post_confirm_next: "/checkout" } } },
      error: null,
    });
    const confirmFd = new FormData();
    confirmFd.set("token_hash", "hash_chk");
    confirmFd.set("type", "signup");
    await expect(confirmEmailOtpAction({}, confirmFd)).rejects.toThrow("NEXT_REDIRECT:/checkout");

    verifyOtp.mockResolvedValueOnce({
      data: { user: { user_metadata: { post_confirm_next: "/admin" } } },
      error: null,
    });
    const adminBlockedFd = new FormData();
    adminBlockedFd.set("token_hash", "hash_adm");
    adminBlockedFd.set("type", "signup");
    await expect(confirmEmailOtpAction({}, adminBlockedFd)).rejects.toThrow(
      "NEXT_REDIRECT:/account?message=email_confirmed",
    );
  });
});
