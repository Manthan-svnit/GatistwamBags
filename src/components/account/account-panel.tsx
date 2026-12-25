import Link from "next/link";
import { LayoutDashboard, LogOut, MessageCircle } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/auth/actions";
import { getCurrentAuthStatus } from "@/lib/auth/require-admin";
import { env } from "@/lib/env";

export interface AccountPanelProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function readFirst(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function getErrorCopy(code: string | undefined): string | undefined {
  switch (code) {
    case "not_authorized":
      return "You've been signed out because this account doesn't have admin access yet. Customer accounts are coming soon.";
    case "access_denied":
      return "Google sign-in was cancelled. Please try again.";
    case "exchange_failed":
      return "Could not complete Google sign-in. Please ensure cookies are enabled and try again.";
    case "oauth_failed":
      return "Google sign-in could not be completed. Please try again.";
    case "auth_error":
      return "We could not verify your account right now. Please try again.";
    default:
      return undefined;
  }
}

export async function AccountPanel({ searchParams }: AccountPanelProps) {
  const params = searchParams ? await searchParams : {};
  const errorParam = readFirst(params.error);
  const access = await getCurrentAuthStatus();

  const whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi Gatistwam! I need help with an order.")}`
    : null;

  const initialError =
    getErrorCopy(errorParam) ??
    (access.ok
      ? undefined
      : access.reason === "error"
        ? "We could not verify your account right now. Please try again."
        : undefined);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      {access.ok ? (
        <section className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="space-y-2 text-center">
            <h2 className="font-heading text-2xl font-semibold text-primary">Signed in</h2>
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
              <span className="break-all">{access.admin.email}</span>
              <Badge variant="new">{access.admin.role}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              You have store admin access. Manage products, categories, and imports from the admin
              panel.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Button asChild className="w-full">
              <Link href="/admin">
                <LayoutDashboard className="size-4" aria-hidden="true" />
                <span>Admin panel</span>
              </Link>
            </Button>
            <form action={signOutAction}>
              <input type="hidden" name="next" value="/account" />
              <Button type="submit" variant="outline" className="w-full">
                <LogOut className="size-4" aria-hidden="true" />
                <span>Log out</span>
              </Button>
            </form>
          </div>
        </section>
      ) : access.reason === "forbidden" ? (
        <section className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <div
            role="alert"
            className="rounded-md border border-warning bg-secondary px-4 py-3 text-sm text-foreground"
          >
            This account doesn&apos;t have admin access yet. Customer accounts are coming soon —
            please log out or contact support if you&apos;re the store owner.
          </div>

          <form action={signOutAction}>
            <input type="hidden" name="next" value="/account" />
            <Button type="submit" variant="outline" className="w-full">
              <LogOut className="size-4" aria-hidden="true" />
              <span>Log out</span>
            </Button>
          </form>
        </section>
      ) : (
        <section className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="space-y-1.5 text-center">
            <h2 className="font-heading text-2xl font-semibold text-primary">Sign in</h2>
            <p className="text-sm text-muted-foreground">
              Sign in with your Gatistwam owner account.
            </p>
          </div>

          <AdminLoginForm nextPath="/account" initialError={initialError} />
        </section>
      )}

      <div className="space-y-3 text-center text-sm text-muted-foreground">
        <p>Customer accounts and order tracking are coming soon.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/collections/all">Start shopping</Link>
          </Button>
          {whatsappHref && (
            <Button asChild variant="outline">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
