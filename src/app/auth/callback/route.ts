import { NextResponse } from "next/server";
import { checkAdminAccess, type AuthAdminClient } from "@/lib/auth/require-admin";
import { getSafeRedirectPath } from "@/lib/auth/safe-redirect";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const safeNext = getSafeRedirectPath(url.searchParams.get("next"), "/admin");
  const errorBase = safeNext === "/account" ? "/account" : "/admin/login";

  if (!code) {
    return NextResponse.redirect(new URL(`${errorBase}?error=oauth_failed`, origin));
  }

  const supabase = await createSupabaseRouteClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL(`${errorBase}?error=oauth_failed`, origin));
  }

  const access = await checkAdminAccess(supabase as unknown as AuthAdminClient);
  if (!access.ok) {
    await supabase.auth.signOut();
    const errorCode = access.reason === "forbidden" ? "not_authorized" : "auth_error";
    return NextResponse.redirect(new URL(`${errorBase}?error=${errorCode}`, origin));
  }

  return NextResponse.redirect(new URL(safeNext, origin));
}
