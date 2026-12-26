import { redirect } from "next/navigation";
import {
  listCustomerOwnOrders,
  type CustomerOrderSummary,
  type OrdersDbClient,
} from "@/lib/admin/orders";
import { loadUserProfile, type CustomerProfile, type ProfileDbClient } from "./profile";
import { getSafeRedirectPath } from "./safe-redirect";
import { createSupabaseServerClient } from "./supabase-server";

export interface AdminUser {
  userId: string;
  email: string;
  role: "owner" | "admin";
}

export interface AccountUser {
  userId: string;
  email: string;
  fullName: string | null;
}

export interface AccountSessionStatus {
  user: AccountUser | null;
  admin: AdminUser | null;
  error?: string;
}

interface AdminRow {
  user_id: string;
  email: string;
  role: string;
}

export interface AuthAdminClient {
  auth: {
    getUser(): Promise<{
      data: {
        user: {
          id: string;
          email?: string;
          user_metadata?: Record<string, unknown>;
        } | null;
      };
      error: { message: string } | null;
    }>;
    mfa?: {
      getAuthenticatorAssuranceLevel(): Promise<{
        data: { currentLevel: string | null; nextLevel: string | null } | null;
        error: { message: string } | null;
      }>;
    };
  };
  from(table: string): {
    select(columns: string): {
      eq(
        column: string,
        value: string,
      ): {
        maybeSingle(): Promise<{
          data: AdminRow | null;
          error: { message: string } | null;
        }>;
      };
    };
  };
}

export type AdminAccessResult =
  | { ok: true; admin: AdminUser }
  | { ok: false; reason: "unauthenticated" }
  | { ok: false; reason: "forbidden"; userId: string }
  | { ok: false; reason: "error"; message: string };

export async function checkAdminAccess(client: AuthAdminClient): Promise<AdminAccessResult> {
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    return { ok: false, reason: "unauthenticated" };
  }

  const adminQuery = await client
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (adminQuery.error) {
    return { ok: false, reason: "error", message: adminQuery.error.message };
  }

  const row = adminQuery.data;
  if (!row || (row.role !== "owner" && row.role !== "admin")) {
    return { ok: false, reason: "forbidden", userId: data.user.id };
  }

  return {
    ok: true,
    admin: {
      userId: row.user_id,
      email: row.email,
      role: row.role,
    },
  };
}

export async function getAccountSessionFromClient(
  client: AuthAdminClient,
): Promise<AccountSessionStatus> {
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    return { user: null, admin: null };
  }

  const rawFullName = data.user.user_metadata?.full_name ?? data.user.user_metadata?.name;
  const fullName =
    typeof rawFullName === "string" && rawFullName.trim().length > 0 ? rawFullName.trim() : null;

  const user: AccountUser = {
    userId: data.user.id,
    email: data.user.email ?? "",
    fullName,
  };

  const adminQuery = await client
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (adminQuery.error) {
    return { user, admin: null, error: adminQuery.error.message };
  }

  const row = adminQuery.data;
  if (!row || (row.role !== "owner" && row.role !== "admin")) {
    return { user, admin: null };
  }

  return {
    user,
    admin: {
      userId: row.user_id,
      email: row.email,
      role: row.role,
    },
  };
}

export async function getCurrentAccountSession(): Promise<AccountSessionStatus> {
  const supabase = await createSupabaseServerClient();
  return getAccountSessionFromClient(supabase as unknown as AuthAdminClient);
}

export async function getCurrentUserProfile(
  userId: string,
  fallbackName: string | null = null,
): Promise<CustomerProfile> {
  const supabase = await createSupabaseServerClient();
  return loadUserProfile(supabase as unknown as ProfileDbClient, userId, fallbackName);
}

export async function getCurrentCustomerOrders(userId: string): Promise<CustomerOrderSummary[]> {
  const supabase = await createSupabaseServerClient();
  return listCustomerOwnOrders(supabase as unknown as OrdersDbClient, userId);
}

export async function getCurrentAuthStatus(): Promise<AdminAccessResult> {
  const supabase = await createSupabaseServerClient();
  return checkAdminAccess(supabase as unknown as AuthAdminClient);
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const result = await getCurrentAuthStatus();
  return result.ok ? result.admin : null;
}

export async function requireAdmin(options?: {
  next?: string;
  allowMfaPending?: boolean;
}): Promise<AdminUser> {
  const supabase = await createSupabaseServerClient();
  const client = supabase as unknown as AuthAdminClient;
  const result = await checkAdminAccess(client);

  if (result.ok) {
    if (!options?.allowMfaPending && client.auth.mfa?.getAuthenticatorAssuranceLevel) {
      const aalRes = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (
        !aalRes.error &&
        aalRes.data?.nextLevel === "aal2" &&
        aalRes.data.currentLevel !== "aal2"
      ) {
        const safeNext = options?.next ? getSafeRedirectPath(options.next, "/admin") : "/admin";
        redirect(`/admin/mfa?next=${encodeURIComponent(safeNext)}`);
      }
    }
    return result.admin;
  }

  if (result.reason === "unauthenticated") {
    const safeNext = options?.next ? getSafeRedirectPath(options.next, "/admin") : "/admin";
    const target =
      safeNext !== "/admin"
        ? `/admin/login?next=${encodeURIComponent(safeNext)}`
        : "/admin/login";
    redirect(target);
  }

  if (result.reason === "forbidden") {
    redirect("/admin/login?error=not_authorized");
  }

  throw new Error(`Unable to verify admin access: ${result.message}`);
}
