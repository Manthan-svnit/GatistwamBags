import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountPanel } from "@/components/account/account-panel";
import type { AdminAccessResult } from "@/lib/auth/require-admin";
import { expectBasicA11y } from "@/test/a11y";
import { metadata } from "./page";

const getCurrentAuthStatus = vi.fn<() => Promise<AdminAccessResult>>();

vi.mock("@/lib/auth/require-admin", () => ({
  getCurrentAuthStatus: () => getCurrentAuthStatus(),
}));

vi.mock("@/lib/auth/actions", () => ({
  signInWithGoogleAction: vi.fn(),
  signInWithPasswordAction: vi.fn(),
  signOutAction: vi.fn(),
}));

describe("account/page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exports noindex metadata", () => {
    expect(metadata.title).toBe("Your account");
    expect(metadata.alternates?.canonical).toBe("/account");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("renders Google and email/password login without sign-up when signed out", async () => {
    getCurrentAuthStatus.mockResolvedValue({ ok: false, reason: "unauthenticated" });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.queryByText(/sign up|create account|register/i)).not.toBeInTheDocument();
    expect(container.querySelectorAll('input[name="next"][value="/account"]')).toHaveLength(2);
    expectBasicA11y(container);
  });

  it("shows a friendly message when a non-admin was signed out", async () => {
    getCurrentAuthStatus.mockResolvedValue({ ok: false, reason: "unauthenticated" });

    const { container } = render(
      await AccountPanel({ searchParams: Promise.resolve({ error: "not_authorized" }) }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/doesn't have admin access yet/i);
    expectBasicA11y(container);
  });

  it("shows Admin panel button and Log out for verified admins", async () => {
    getCurrentAuthStatus.mockResolvedValue({
      ok: true,
      admin: { userId: "u-owner", email: "owner@gatistwam.in", role: "owner" },
    });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("owner@gatistwam.in")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Admin panel" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(container.querySelector('input[name="next"][value="/account"]')).toBeInTheDocument();
    expectBasicA11y(container);
  });

  it("shows a friendly message and Log out button if a non-admin session reaches /account", async () => {
    getCurrentAuthStatus.mockResolvedValue({
      ok: false,
      reason: "forbidden",
      userId: "u-shopper",
    });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("alert")).toHaveTextContent(/doesn't have admin access yet/i);
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Admin panel" })).not.toBeInTheDocument();
    expectBasicA11y(container);
  });
});
