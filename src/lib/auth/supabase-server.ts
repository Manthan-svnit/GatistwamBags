import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseAuthEnv } from "@/lib/server-env";

// Auth uses the anon key ONLY — never the service-role key — and works even when CATALOG_SOURCE is unset.

export async function createSupabaseServerClient() {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = getSupabaseAuthEnv();
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate response cookies directly;
          // session refresh is handled by POST /auth/refresh and auth Route Handlers/Actions.
        }
      },
    },
  });
}

export async function createSupabaseRouteClient() {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = getSupabaseAuthEnv();
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
}
