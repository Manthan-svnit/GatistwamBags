import { NextResponse } from "next/server";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";

// OpenNext-friendly session refresh endpoint (avoids experimental Node-runtime proxy.ts on Cloudflare Workers).
export async function POST() {
  const supabase = await createSupabaseRouteClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({ authenticated: true }, { status: 200 });
}
