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
}

const passwordLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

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
    return { error: "Invalid email or password." };
  }

  const access = await checkAdminAccess(supabase as unknown as AuthAdminClient);
  if (!access.ok) {
    await supabase.auth.signOut();
    if (access.reason === "forbidden") {
      return {
        error:
          safeNext === "/account"
            ? "You've been signed out because this account doesn't have admin access yet. Customer accounts are coming soon."
            : "This account is not authorized to access the admin panel.",
      };
    }
    return { error: "Could not verify admin access. Please try again." };
  }

  redirect(safeNext);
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
