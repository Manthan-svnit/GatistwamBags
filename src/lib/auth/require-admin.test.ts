import { describe, expect, it } from "vitest";
import { getSupabaseAuthEnv } from "@/lib/server-env";
import { checkAdminAccess, type AuthAdminClient } from "./require-admin";

function createFakeAuthClient({
  user = null,
  authError = null,
  adminRow = null,
  adminError = null,
}: {
  user?: { id: string; email?: string } | null;
  authError?: { message: string } | null;
  adminRow?: { user_id: string; email: string; role: string } | null;
  adminError?: { message: string } | null;
}): AuthAdminClient {
  return {
    auth: {
      getUser: async () => ({ data: { user }, error: authError }),
    },
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: async () => ({ data: adminRow, error: adminError }),
              };
            },
          };
        },
      };
    },
  };
}

describe("checkAdminAccess & getSupabaseAuthEnv", () => {
  it("validates Supabase auth env vars even when CATALOG_SOURCE is unset", () => {
    expect(() => getSupabaseAuthEnv({})).toThrow();
    expect(
      getSupabaseAuthEnv({
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toEqual({
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "anon-key",
    });
  });

  it("rejects unauthenticated requests", async () => {
    const client = createFakeAuthClient({ user: null });
    expect(await checkAdminAccess(client)).toEqual({ ok: false, reason: "unauthenticated" });

    const errorClient = createFakeAuthClient({
      user: { id: "u1" },
      authError: { message: "JWT expired" },
    });
    expect(await checkAdminAccess(errorClient)).toEqual({ ok: false, reason: "unauthenticated" });
  });

  it("forbids signed-in users not present in admin_users", async () => {
    const client = createFakeAuthClient({
      user: { id: "u1", email: "shopper@example.com" },
      adminRow: null,
    });
    expect(await checkAdminAccess(client)).toEqual({
      ok: false,
      reason: "forbidden",
      userId: "u1",
    });
  });

  it("surfaces errors when checking admin_users fails", async () => {
    const client = createFakeAuthClient({
      user: { id: "u1" },
      adminError: { message: "permission denied" },
    });
    expect(await checkAdminAccess(client)).toEqual({
      ok: false,
      reason: "error",
      message: "permission denied",
    });
  });

  it("allows verified owner and admin rows", async () => {
    const client = createFakeAuthClient({
      user: { id: "u1", email: "owner@example.com" },
      adminRow: { user_id: "u1", email: "owner@example.com", role: "owner" },
    });
    expect(await checkAdminAccess(client)).toEqual({
      ok: true,
      admin: { userId: "u1", email: "owner@example.com", role: "owner" },
    });
  });
});
