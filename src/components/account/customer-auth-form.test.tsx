import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import { CustomerAuthForm } from "./customer-auth-form";

vi.mock("@/lib/auth/actions", () => ({
  signInWithGoogleAction: vi.fn(async () => undefined),
  signInWithPasswordAction: vi.fn(async () => ({})),
  signUpCustomerAction: vi.fn(async () => ({})),
}));

describe("CustomerAuthForm", () => {
  it("wires tablist/tab/tabpanel ARIA attributes, keyboard arrows, and error scoping", () => {
    const view = render(<CustomerAuthForm initialError="Google sign-in was cancelled." />);

    const signinTab = screen.getByRole("tab", { name: "Sign in" });
    const signupTab = screen.getByRole("tab", { name: "Create account" });

    expect(signinTab).toHaveAttribute("aria-controls", "account-panel-signin");
    expect(signinTab).toHaveAttribute("aria-selected", "true");
    expect(signupTab).toHaveAttribute("aria-controls", "account-panel-signup");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "account-tab-signin");
    expect(screen.getByText("Google sign-in was cancelled.")).toBeInTheDocument();

    fireEvent.keyDown(signinTab, { key: "ArrowRight" });
    expect(signupTab).toHaveAttribute("aria-selected", "true");
    expect(signupTab).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "account-tab-signup");
    expect(screen.queryByText("Google sign-in was cancelled.")).not.toBeInTheDocument();

    fireEvent.keyDown(signupTab, { key: "ArrowLeft" });
    expect(signinTab).toHaveAttribute("aria-selected", "true");
    expectBasicA11y(view.container);
  });
});
