"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSiteUrl } from "@/lib/seo/site-url";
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
      return { error: "This account is not authorized to access the admin panel." };
    }
    return { error: "Could not verify admin access. Please try again." };
  }

  redirect(getSafeRedirectPath(parsed.data.next, "/admin"));
}

export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  const nextField = formData.get("next");
  const rawNext = typeof nextField === "string" ? nextField : undefined;
  const safeNext = getSafeRedirectPath(rawNext, "/admin");
  const callbackUrl = `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(safeNext)}`;

  const supabase = await createSupabaseRouteClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl,
    },
  });

  if (error || !data.url || !(data.url.startsWith("https://") || data.url.startsWith("http://"))) {
    redirect("/admin/login?error=oauth_failed");
  }

  redirect(data.url);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseRouteClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
