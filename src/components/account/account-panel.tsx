import Link from "next/link";
import { LayoutDashboard, LogOut, MessageCircle } from "lucide-react";
import { CustomerAuthForm } from "@/components/account/customer-auth-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/auth/actions";
import { getCurrentAccountSession } from "@/lib/auth/require-admin";
import { env } from "@/lib/env";

export interface AccountPanelProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function readFirst(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function getErrorCopy(code: string | undefined): string | undefined {
  switch (code) {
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

function getMessageCopy(code: string | undefined): string | undefined {
  switch (code) {
    case "password_updated":
      return "Your password has been updated.";
    case "email_confirmed":
      return "Your email is confirmed. You are now signed in.";
    default:
      return undefined;
  }
}

export async function AccountPanel({ searchParams }: AccountPanelProps) {
  const params = searchParams ? await searchParams : {};
  const errorParam = readFirst(params.error);
  const messageParam = readFirst(params.message);
  const session = await getCurrentAccountSession();

  const whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi Gatistwam! I need help with an order.")}`
    : null;

  const initialError = getErrorCopy(errorParam);
  const initialMessage = getMessageCopy(messageParam);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      {session.user ? (
        <section className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="space-y-2 text-center">
            <h2 className="font-heading text-2xl font-semibold text-primary">
              {session.user.fullName ? `Welcome, ${session.user.fullName}` : "Welcome back"}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
              <span className="break-all">{session.user.email}</span>
              <Badge variant={session.admin ? "new" : "handmade"}>
                {session.admin ? session.admin.role : "Customer"}
              </Badge>
            </div>
            {initialMessage && (
              <p
                role="status"
                className="rounded-md border border-success/40 bg-secondary px-3 py-2 text-sm font-medium text-foreground"
              >
                {initialMessage}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {session.admin
                ? "You have store admin access. Manage products, categories, content, and reviews from the admin panel."
                : "You are signed in. Order history and tracking are coming soon."}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {session.admin && (
              <Button asChild className="w-full">
                <Link href="/admin">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  <span>Admin panel</span>
                </Link>
              </Button>
            )}
            <form action={signOutAction}>
              <input type="hidden" name="next" value="/account" />
              <Button type="submit" variant="outline" className="w-full">
                <LogOut className="size-4" aria-hidden="true" />
                <span>Log out</span>
              </Button>
            </form>
          </div>
        </section>
      ) : (
        <section className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="space-y-1.5 text-center">
            <h2 className="font-heading text-2xl font-semibold text-primary">
              Sign in or create account
            </h2>
            <p className="text-sm text-muted-foreground">
              Access your Gatistwam account with Google or email.
            </p>
          </div>

          <CustomerAuthForm initialError={initialError} initialMessage={initialMessage} />
        </section>
      )}

      <div className="space-y-3 text-center text-sm text-muted-foreground">
        <p>Need help with an order? Reach out anytime.</p>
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
