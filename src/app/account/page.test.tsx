import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountPanel } from "@/components/account/account-panel";
import type { CustomerOrderSummary } from "@/lib/admin/orders";
import type { CustomerProfile } from "@/lib/auth/profile";
import type { AccountSessionStatus } from "@/lib/auth/require-admin";
import { expectBasicA11y } from "@/test/a11y";
import ForgotPasswordPage, { metadata as forgotMeta } from "./forgot-password/page";
import { metadata } from "./page";
import ResetPasswordPage, { metadata as resetMeta } from "./reset-password/page";

const getCurrentAccountSession = vi.fn<() => Promise<AccountSessionStatus>>();
const getCurrentUserProfile = vi.fn<
  (userId: string, fallbackName?: string | null) => Promise<CustomerProfile>
>();
const getCurrentCustomerOrders = vi.fn<(userId: string) => Promise<CustomerOrderSummary[]>>();

const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("@/lib/auth/require-admin", () => ({
  getCurrentAccountSession: () => getCurrentAccountSession(),
  getCurrentUserProfile: (userId: string, fallbackName?: string | null) =>
    getCurrentUserProfile(userId, fallbackName),
  getCurrentCustomerOrders: (userId: string) => getCurrentCustomerOrders(userId),
}));

vi.mock("@/lib/auth/actions", () => ({
  signInWithGoogleAction: vi.fn(),
  signInWithPasswordAction: vi.fn(),
  signUpCustomerAction: vi.fn(),
  requestPasswordResetAction: vi.fn(),
  updatePasswordAction: vi.fn(),
  signOutAction: vi.fn(),
}));

vi.mock("@/lib/auth/profile-actions", () => ({
  updateProfileAction: vi.fn(async () => ({ ok: true, message: "Profile updated." })),
}));

describe("account pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentUserProfile.mockImplementation(async (_id, fallbackName) => ({
      fullName: fallbackName ?? "",
      phone: "9876543210",
      addressLine1: "12 MG Road",
      addressLine2: null,
      city: "Ahmedabad",
      state: "Gujarat",
      pinCode: "380001",
    }));
    getCurrentCustomerOrders.mockResolvedValue([
      {
        id: "ord-1",
        orderNumber: "GTW-ABCD1234",
        status: "pending",
        paymentStatus: "unpaid",
        subtotalPaise: 50000,
        shippingPaise: 9900,
        totalPaise: 59900,
        createdAt: "2026-12-25T10:00:00.000Z",
        items: [
          {
            id: "item-1",
            productName: "Royal X bag",
            productSlug: "royal-x-bag",
            variantLabel: "Green",
            sku: "RX-1",
            unitPricePaise: 50000,
            quantity: 1,
            lineTotalPaise: 50000,
          },
        ],
      },
    ]);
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

  it("keeps signed-in customers on profile view, hides Admin panel, and supports editing with read-only email", async () => {
    getCurrentAccountSession.mockResolvedValue({
      user: { userId: "u-shopper", email: "aditi@example.com", fullName: "Aditi Rao" },
      admin: null,
    });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("Welcome, Aditi Rao")).toBeInTheDocument();
    expect(screen.getAllByText("aditi@example.com").length).toBeGreaterThan(0);
    expect(screen.getByText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getByText(/PIN 380001/)).toBeInTheDocument();
    expect(screen.getByText("Customer")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Admin panel" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.getByText("GTW-ABCD1234")).toBeInTheDocument();
    expect(screen.getByText("Unpaid")).toBeInTheDocument();
    expectBasicA11y(container);

    fireEvent.click(screen.getByRole("button", { name: "Edit profile" }));
    expect(screen.getByLabelText("Full name")).toHaveValue("Aditi Rao");
    expect(screen.getByLabelText("Email address")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("PIN code")).toHaveValue("380001");
    expect(screen.getByLabelText("State / Union Territory")).toHaveValue("Gujarat");
    expectBasicA11y(container);
  });

  it("shows Admin panel button and Log out for verified admins", async () => {
    getCurrentAccountSession.mockResolvedValue({
      user: { userId: "u-owner", email: "owner@gatistwam.in", fullName: "Owner" },
      admin: { userId: "u-owner", email: "owner@gatistwam.in", role: "owner" },
    });

    const { container } = render(await AccountPanel({ searchParams: Promise.resolve({}) }));
    expect(screen.getAllByText("owner@gatistwam.in").length).toBeGreaterThan(0);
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

  it("shows inline checkout sign-in notice, propagates safe next=/checkout, and blocks unsafe next values", async () => {
    getCurrentAccountSession.mockResolvedValue({ user: null, admin: null });

    const { container } = render(
      await AccountPanel({ searchParams: Promise.resolve({ next: "/checkout" }) }),
    );
    expect(screen.getByText("You have to sign in first to place an order.")).toBeInTheDocument();
    const hiddenNexts = Array.from(container.querySelectorAll('input[name="next"]'));
    expect(hiddenNexts.length).toBeGreaterThanOrEqual(2);
    for (const input of hiddenNexts) {
      expect(input).toHaveValue("/checkout");
    }

    const unsafe = render(
      await AccountPanel({ searchParams: Promise.resolve({ next: "https://evil.com" }) }),
    );
    expect(unsafe.container.querySelector('input[name="next"]')).toHaveValue("/account");
    unsafe.unmount();

    getCurrentAccountSession.mockResolvedValue({
      user: { userId: "u-shopper", email: "aditi@example.com", fullName: "Aditi" },
      admin: null,
    });
    await expect(
      AccountPanel({ searchParams: Promise.resolve({ next: "/checkout" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/checkout");
  });
});
