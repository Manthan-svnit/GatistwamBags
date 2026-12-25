import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { expectBasicA11y } from "@/test/a11y";
import { metadata as layoutMetadata } from "./layout";
import { metadata as loginMetadata } from "./login/page";
import AdminDashboardPage, { metadata as dashboardMetadata } from "./page";

vi.mock("@/lib/auth/actions", () => ({
  signInWithGoogleAction: vi.fn(),
  signInWithPasswordAction: vi.fn(),
  signOutAction: vi.fn(),
}));

vi.mock("@/lib/auth/require-admin", () => ({
  requireAdmin: async () => ({
    userId: "u-1",
    email: "admin@gatistwam.in",
    role: "owner",
  }),
  getCurrentAdmin: async () => null,
}));

describe("admin pages", () => {
  it("sets noindex robots on admin layout, login, and dashboard", () => {
    expect(layoutMetadata.robots).toEqual({ index: false, follow: false });
    expect(loginMetadata.robots).toEqual({ index: false, follow: false });
    expect(dashboardMetadata.robots).toEqual({ index: false, follow: false });
  });

  it("renders admin dashboard placeholder with one h1 and passes basic a11y", async () => {
    const { container } = render(await AdminDashboardPage());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(/admin@gatistwam\.in/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
    expectBasicA11y(container);
  });

  it("renders Google and email/password login form without a sign-up form", () => {
    const { container } = render(<AdminLoginForm nextPath="/admin" />);
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.queryByText(/sign up|create account|register/i)).not.toBeInTheDocument();
    expectBasicA11y(container);
  });
});
