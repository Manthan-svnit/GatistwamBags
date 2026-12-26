"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "./require-admin";
import { getSafeRedirectPath } from "./safe-redirect";
import { createSupabaseRouteClient } from "./supabase-server";

export interface MfaActionResult {
  ok: boolean;
  error?: string;
  message?: string;
  factorId?: string;
  qrCode?: string;
  secret?: string;
}

const codeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app.");

export async function enrollTotpAction(): Promise<MfaActionResult> {
  await requireAdmin({ next: "/admin/security" });
  const supabase = await createSupabaseRouteClient();

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Gatistwam Admin Authenticator",
  });

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not start authenticator setup." };
  }

  return {
    ok: true,
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

export async function verifyAndEnableTotpAction(
  factorId: string,
  code: string,
): Promise<MfaActionResult> {
  await requireAdmin({ next: "/admin/security", allowMfaPending: true });

  const parsedCode = codeSchema.safeParse(code);
  if (!parsedCode.success) {
    return { ok: false, error: parsedCode.error.issues[0]?.message ?? "Invalid code." };
  }

  const supabase = await createSupabaseRouteClient();
  const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: parsedCode.data,
  });

  if (verifyError) {
    return { ok: false, error: "Invalid or expired code. Please try again." };
  }

  const { error: rpcError } = await supabase.rpc("admin_set_own_mfa_required", {
    p_required: true,
  });

  if (rpcError) {
    return {
      ok: false,
      error: `Authenticator verified, but DB enforcement failed: ${rpcError.message}`,
    };
  }

  revalidatePath("/admin/security");
  return { ok: true, message: "Two-factor authentication is now enabled." };
}

export async function disableTotpAction(factorId: string): Promise<MfaActionResult> {
  await requireAdmin({ next: "/admin/security" });
  const supabase = await createSupabaseRouteClient();

  const aalRes = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalRes.data?.currentLevel !== "aal2") {
    return { ok: false, error: "Verify your 2FA code before disabling two-factor authentication." };
  }

  const { error: rpcError } = await supabase.rpc("admin_set_own_mfa_required", {
    p_required: false,
  });
  if (rpcError) {
    return { ok: false, error: rpcError.message || "Could not disable 2FA enforcement." };
  }

  const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId });
  if (unenrollError) {
    return { ok: false, error: unenrollError.message || "Could not remove authenticator app." };
  }

  revalidatePath("/admin/security");
  return { ok: true, message: "Two-factor authentication has been disabled." };
}

export async function verifyMfaChallengeAction(
  factorId: string,
  code: string,
  nextPath: string,
): Promise<MfaActionResult> {
  await requireAdmin({ allowMfaPending: true });

  const parsedCode = codeSchema.safeParse(code);
  if (!parsedCode.success) {
    return { ok: false, error: parsedCode.error.issues[0]?.message ?? "Invalid code." };
  }

  const supabase = await createSupabaseRouteClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: parsedCode.data,
  });

  if (error) {
    return { ok: false, error: "Invalid or expired code. Please try again." };
  }

  redirect(getSafeRedirectPath(nextPath, "/admin"));
}
