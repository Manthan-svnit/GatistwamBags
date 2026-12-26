import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_NEXT_COOKIE, resolveOAuthOrigin } from "@/lib/auth/request-origin";
import { checkAdminAccess, type AuthAdminClient } from "@/lib/auth/require-admin";
import { getSafeRedirectPath } from "@/lib/auth/safe-redirect";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";

function redirectClearingNext(target: URL): NextResponse {
  const response = NextResponse.redirect(target);
  const secure = target.protocol === "https:";
  response.cookies.set(AUTH_NEXT_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure,
  });
  response.cookies.set(AUTH_NEXT_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/auth/callback",
    maxAge: 0,
    secure,
  });
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = resolveOAuthOrigin(request.headers, url.origin);
  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error");
  const type = url.searchParams.get("type");

  const cookieStore = await cookies();
  const rawNext = url.searchParams.get("next") ?? cookieStore.get(AUTH_NEXT_COOKIE)?.value;
  const fallbackDest = type === "recovery" ? "/account/reset-password" : "/admin";
  const safeNext = getSafeRedirectPath(rawNext, fallbackDest);
  const isAdminDest = safeNext === "/admin" || safeNext.startsWith("/admin/");
  const errorBase = isAdminDest
    ? "/admin/login"
    : safeNext !== "/account" && safeNext !== "/account/reset-password"
      ? `/account?next=${encodeURIComponent(safeNext)}`
      : "/account";
  const errorSep = errorBase.includes("?") ? "&" : "?";

  if (oauthError) {
    const errorCode = oauthError === "access_denied" ? "access_denied" : "oauth_failed";
    return redirectClearingNext(new URL(`${errorBase}${errorSep}error=${errorCode}`, origin));
  }

  if (!code) {
    return redirectClearingNext(new URL(`${errorBase}${errorSep}error=oauth_failed`, origin));
  }

  const supabase = await createSupabaseRouteClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("OAuth code exchange failed:", error.message);
    return redirectClearingNext(new URL(`${errorBase}${errorSep}error=exchange_failed`, origin));
  }

  if (type === "recovery" || safeNext === "/account/reset-password") {
    return redirectClearingNext(new URL("/account/reset-password", origin));
  }

  // Only verify admin_users when heading into /admin.
  // Customers stay signed in and are never signed out for not being admins.
  if (isAdminDest) {
    const access = await checkAdminAccess(supabase as unknown as AuthAdminClient);
    if (!access.ok) {
      const errorCode = access.reason === "forbidden" ? "not_authorized" : "auth_error";
      return redirectClearingNext(new URL(`/admin/login?error=${errorCode}`, origin));
    }
  }

  if (type === "signup" && safeNext === "/account") {
    return redirectClearingNext(new URL("/account?message=email_confirmed", origin));
  }

  return redirectClearingNext(new URL(safeNext, origin));
}
