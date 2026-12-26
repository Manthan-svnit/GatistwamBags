"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSiteUrl } from "@/lib/seo/site-url";
import { AUTH_NEXT_COOKIE, resolveOAuthOrigin } from "./request-origin";
import { checkAdminAccess, type AuthAdminClient } from "./require-admin";
import { getSafeRedirectPath } from "./safe-redirect";
import { createSupabaseRouteClient } from "./supabase-server";

export interface LoginActionState {
  error?: string;
  success?: string;
}

const passwordLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

const customerSignUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80, "Name is too long."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters.").max(128),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

const confirmOtpSchema = z.object({
  token_hash: z.string().trim().min(1, "Missing verification token.").max(512),
  type: z.enum(["signup", "email", "recovery"]),
});

export async function confirmEmailOtpAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = confirmOtpSchema.safeParse({
    token_hash: formData.get("token_hash"),
    type: formData.get("type"),
  });

  if (!parsed.success) {
    return { error: "This verification link is invalid or incomplete. Please request a new one." };
  }

  const supabase = await createSupabaseRouteClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: parsed.data.token_hash,
    type: parsed.data.type,
  });

  if (error) {
    return { error: "This link is invalid or has expired. Please request a new one." };
  }

  if (parsed.data.type === "recovery") {
    redirect("/account/reset-password");
  }

  redirect("/account?message=email_confirmed");
}

export async function signInWithPasswordAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const nextField = formData.get("next");
  const parsed = passwordLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: typeof nextField === "string" ? nextField : undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Enter a valid email and password.",
    };
  }

  const safeNext = getSafeRedirectPath(parsed.data.next, "/admin");
  const supabase = await createSupabaseRouteClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (/email not confirmed/i.test(error.message)) {
      return { error: "Please confirm your email address using the link we sent before signing in." };
    }
    return { error: "Invalid email or password." };
  }

  // Only enforce admin_users when navigating into /admin.
  // Customers stay signed in and are never signed out for not being admins.
  if (safeNext === "/admin" || safeNext.startsWith("/admin/")) {
    const access = await checkAdminAccess(supabase as unknown as AuthAdminClient);
    if (!access.ok) {
      if (access.reason === "forbidden") {
        return {
          error: "This account is signed in, but does not have admin access.",
        };
      }
      return { error: "Could not verify admin access. Please try again." };
    }
  }

  redirect(safeNext);
}

export async function signUpCustomerAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = customerSignUpSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
    };
  }

  const headerStore = await headers();
  const origin = resolveOAuthOrigin(headerStore, getSiteUrl());
  const callbackUrl = `${origin}/auth/callback`;

  const cookieStore = await cookies();
  cookieStore.set(AUTH_NEXT_COOKIE, "/account", {
    httpOnly: true,
    sameSite: "lax",
    path: "/auth/callback",
    maxAge: 600,
    secure: origin.startsWith("https://"),
  });

  const supabase = await createSupabaseRouteClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: callbackUrl,
    },
  });

  if (error) {
    return { error: "Could not create your account. Please try again or sign in." };
  }

  if (data.session) {
    redirect("/account");
  }

  return {
    success: "Check your email to confirm your account before signing in.",
  };
}

export async function requestPasswordResetAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const headerStore = await headers();
  const origin = resolveOAuthOrigin(headerStore, getSiteUrl());
  const callbackUrl = `${origin}/auth/callback`;

  const cookieStore = await cookies();
  cookieStore.set(AUTH_NEXT_COOKIE, "/account/reset-password", {
    httpOnly: true,
    sameSite: "lax",
    path: "/auth/callback",
    maxAge: 600,
    secure: origin.startsWith("https://"),
  });

  const supabase = await createSupabaseRouteClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: callbackUrl,
  });

  if (error) {
    console.error("Password reset request failed:", error.message);
  }

  // Always return a generic message to avoid revealing whether an email exists.
  return {
    success: "If an account exists for that email, we've sent a password reset link.",
  };
}

export async function updatePasswordAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your new password.",
    };
  }

  const supabase = await createSupabaseRouteClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { error: "Your reset link has expired. Please request a new password reset link." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Could not update your password. Please try again." };
  }

  redirect("/account?message=password_updated");
}

export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  const nextField = formData.get("next");
  const rawNext = typeof nextField === "string" ? nextField : undefined;
  const safeNext = getSafeRedirectPath(rawNext, "/admin");
  const errorBase = safeNext === "/account" ? "/account" : "/admin/login";

  const headerStore = await headers();
  const origin = resolveOAuthOrigin(headerStore, getSiteUrl());
  const callbackUrl = `${origin}/auth/callback`;

  const cookieStore = await cookies();
  cookieStore.set(AUTH_NEXT_COOKIE, safeNext, {
    httpOnly: true,
    sameSite: "lax",
    path: "/auth/callback",
    maxAge: 600,
    secure: origin.startsWith("https://"),
  });

  const supabase = await createSupabaseRouteClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl,
    },
  });

  if (error || !data.url || !(data.url.startsWith("https://") || data.url.startsWith("http://"))) {
    if (error) {
      console.error("Google OAuth initiation failed:", error.message);
    }
    redirect(`${errorBase}?error=oauth_failed`);
  }

  redirect(data.url);
}

export async function signOutAction(formData?: FormData): Promise<void> {
  const nextField = formData?.get("next");
  const redirectTo = getSafeRedirectPath(
    typeof nextField === "string" ? nextField : undefined,
    "/admin/login",
  );
  const supabase = await createSupabaseRouteClient();
  await supabase.auth.signOut();
  redirect(redirectTo);
}
