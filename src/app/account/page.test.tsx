import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountPanel } from "@/components/account/account-panel";
import type { AccountSessionStatus } from "@/lib/auth/require-admin";
import { expectBasicA11y } from "@/test/a11y";
import ForgotPasswordPage, { metadata as forgotMeta } from "./forgot-password/page";
import { metadata } from "./page";
import ResetPasswordPage, { metadata as resetMeta } from "./reset-password/page";

const getCurrentAccountSession = vi.fn<() => Promise<AccountSessionStatus>>();

vi.mock("@/lib/auth/require-admin", () => ({
  getCurrentAccountSession: () => getCurrentAccountSession(),
}));

vi.mock("@/lib/auth/actions", () => ({
  signInWithGoogleAction: vi.fn(),
  signInWithPasswordAction: vi.fn(),
  signUpCustomerAction: vi.fn(),
  requestPasswordResetAction: vi.fn(),
  updatePasswordAction: vi.fn(),
  signOutAction: vi.fn(),
}));

describe("account pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exports noindex metadata on /account, forgot-password, and reset-password", () => {
    expect(metadata.title).toBe("Your account");
    expect(metadata.alternates?.canonical).toBe("/account");
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(forgotMeta.robots).toEqual({ index: false, follow: false });
    expect(resetMeta.robots).toEqual({ index: false, follow: false });
  });

  it("renders Sign in / Create account tabs, Google, email/password, and Forgot password when signed out", async () => {
    getCurrentAccountSession.mockResolvedValue({ user: null, admin: null });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/account/forgot-password",
    );
    expectBasicA11y(container);

    fireEvent.click(screen.getByRole("tab", { name: "Create account" }));
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
    expectBasicA11y(container);
  });

  it("keeps signed-in customers logged in and hides the Admin panel button", async () => {
    getCurrentAccountSession.mockResolvedValue({
      user: { userId: "u-shopper", email: "aditi@example.com", fullName: "Aditi Rao" },
      admin: null,
    });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("Welcome, Aditi Rao")).toBeInTheDocument();
    expect(screen.getByText("aditi@example.com")).toBeInTheDocument();
    expect(screen.getByText("Customer")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Admin panel" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expectBasicA11y(container);
  });

  it("shows Admin panel button and Log out for verified admins", async () => {
    getCurrentAccountSession.mockResolvedValue({
      user: { userId: "u-owner", email: "owner@gatistwam.in", fullName: "Owner" },
      admin: { userId: "u-owner", email: "owner@gatistwam.in", role: "owner" },
    });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("owner@gatistwam.in")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Admin panel" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expectBasicA11y(container);
  });

  it("renders forgot-password and reset-password pages accessibly", async () => {
    const forgot = render(<ForgotPasswordPage />);
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeInTheDocument();
    expectBasicA11y(forgot.container);
    forgot.unmount();

    getCurrentAccountSession.mockResolvedValue({ user: null, admin: null });
    const expired = render(await ResetPasswordPage());
    expect(screen.getByRole("link", { name: "Request new link" })).toHaveAttribute(
      "href",
      "/account/forgot-password",
    );
    expectBasicA11y(expired.container);
    expired.unmount();

    getCurrentAccountSession.mockResolvedValue({
      user: { userId: "u-shopper", email: "aditi@example.com", fullName: "Aditi" },
      admin: null,
    });
    const reset = render(await ResetPasswordPage());
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm new password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update password" })).toBeInTheDocument();
    expectBasicA11y(reset.container);
  });
});
