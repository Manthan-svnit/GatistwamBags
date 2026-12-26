import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmOtpForm } from "@/components/account/confirm-otp-form";
import { expectBasicA11y } from "@/test/a11y";
import { metadata } from "./page";

vi.mock("@/lib/auth/actions", () => ({
  confirmEmailOtpAction: vi.fn(async () => ({})),
}));

describe("auth/confirm page", () => {
  it("is marked noindex and nofollow", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("renders a POST form button with hidden token_hash and type for signup and recovery", () => {
    const signup = render(<ConfirmOtpForm tokenHash="tok_signup_123" type="signup" />);
    expect(screen.getByRole("button", { name: "Confirm email address" })).toBeInTheDocument();
    expect(signup.container.querySelector('input[name="token_hash"]')).toHaveValue("tok_signup_123");
    expect(signup.container.querySelector('input[name="type"]')).toHaveValue("signup");
    expectBasicA11y(signup.container);
    signup.unmount();

    const recovery = render(<ConfirmOtpForm tokenHash="tok_rec_456" type="recovery" />);
    expect(screen.getByRole("button", { name: "Continue to reset password" })).toBeInTheDocument();
    expect(recovery.container.querySelector('input[name="token_hash"]')).toHaveValue("tok_rec_456");
    expect(recovery.container.querySelector('input[name="type"]')).toHaveValue("recovery");
    expectBasicA11y(recovery.container);
  });
});
