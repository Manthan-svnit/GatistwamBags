import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MfaSecurityManager } from "@/components/admin/mfa-security-manager";
import { MfaVerifyForm } from "@/components/admin/mfa-verify-form";
import { expectBasicA11y } from "@/test/a11y";
import { metadata as mfaMeta } from "../mfa/page";
import { metadata as securityMeta } from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/auth/mfa-actions", () => ({
  enrollTotpAction: vi.fn(),
  verifyAndEnableTotpAction: vi.fn(),
  disableTotpAction: vi.fn(),
  verifyMfaChallengeAction: vi.fn(),
}));

describe("admin 2FA security & verification screens", () => {
  it("sets noindex metadata on /admin/security and /admin/mfa", () => {
    expect(securityMeta.robots).toEqual({ index: false, follow: false });
    expect(mfaMeta.robots).toEqual({ index: false, follow: false });
  });

  it("renders MfaSecurityManager with recovery steps and MfaVerifyForm accessibly", () => {
    const sec = render(
      <MfaSecurityManager enrolledFactorId={null} mfaRequiredInDb={false} />,
    );
    expect(screen.getByRole("button", { name: "Set up authenticator app" })).toBeInTheDocument();
    expect(screen.getByText(/Recovery if you lose your phone/i)).toBeInTheDocument();
    expectBasicA11y(sec.container);
    sec.unmount();

    const verify = render(<MfaVerifyForm factorId="f-1" nextPath="/admin" />);
    expect(screen.getByLabelText("6-digit authenticator code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verify and continue" })).toBeInTheDocument();
    expectBasicA11y(verify.container);
  });
});
