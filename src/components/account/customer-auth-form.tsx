"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  signInWithGoogleAction,
  signInWithPasswordAction,
  signUpCustomerAction,
  type LoginActionState,
} from "@/lib/auth/actions";

export interface CustomerAuthFormProps {
  nextPath?: string;
  initialError?: string;
  initialMessage?: string;
}

const initialState: LoginActionState = {};

export function CustomerAuthForm({
  nextPath = "/account",
  initialError,
  initialMessage,
}: CustomerAuthFormProps) {
  const [mode, setMode] = React.useState<"signin" | "signup">("signin");
  const signinTabRef = React.useRef<HTMLButtonElement>(null);
  const signupTabRef = React.useRef<HTMLButtonElement>(null);

  const [loginState, loginAction, isLoginPending] = React.useActionState(
    signInWithPasswordAction,
    initialState,
  );
  const [signUpState, signUpAction, isSignUpPending] = React.useActionState(
    signUpCustomerAction,
    initialState,
  );

  const errorMessage =
    mode === "signin" ? (loginState.error ?? initialError) : signUpState.error;
  const successMessage = mode === "signup" ? (signUpState.success ?? initialMessage) : initialMessage;

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const nextMode = mode === "signin" ? "signup" : "signin";
      setMode(nextMode);
      (nextMode === "signin" ? signinTabRef : signupTabRef).current?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      setMode("signin");
      signinTabRef.current?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      setMode("signup");
      signupTabRef.current?.focus();
    }
  };

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Account access"
        className="grid grid-cols-2 gap-1 rounded-md border border-border bg-secondary p-1"
      >
        <button
          ref={signinTabRef}
          id="account-tab-signin"
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          aria-controls="account-panel-signin"
          tabIndex={mode === "signin" ? 0 : -1}
          onClick={() => setMode("signin")}
          onKeyDown={handleTabKeyDown}
          className={
            mode === "signin"
              ? "inline-flex min-h-11 items-center justify-center rounded-sm bg-card px-3 text-sm font-semibold text-primary shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              : "inline-flex min-h-11 items-center justify-center rounded-sm px-3 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          }
        >
          Sign in
        </button>
        <button
          ref={signupTabRef}
          id="account-tab-signup"
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          aria-controls="account-panel-signup"
          tabIndex={mode === "signup" ? 0 : -1}
          onClick={() => setMode("signup")}
          onKeyDown={handleTabKeyDown}
          className={
            mode === "signup"
              ? "inline-flex min-h-11 items-center justify-center rounded-sm bg-card px-3 text-sm font-semibold text-primary shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              : "inline-flex min-h-11 items-center justify-center rounded-sm px-3 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          }
        >
          Create account
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-md border border-success/40 bg-secondary px-3.5 py-2.5 text-sm font-medium text-foreground"
        >
          {successMessage}
        </div>
      )}

      <form action={signInWithGoogleAction}>
        <input type="hidden" name="next" value={nextPath} />
        <Button type="submit" variant="outline" className="w-full">
          Continue with Google
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          or
        </span>
        <Separator className="flex-1" />
      </div>

      {mode === "signin" ? (
        <div
          id="account-panel-signin"
          role="tabpanel"
          aria-labelledby="account-tab-signin"
        >
          <form action={loginAction} className="space-y-4">
          <input type="hidden" name="next" value={nextPath} />

          <FormField label="Email address" htmlFor="account-signin-email">
            {(props) => (
              <Input
                {...props}
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
            )}
          </FormField>

          <FormField label="Password" htmlFor="account-signin-password">
            {(props) => (
              <Input
                {...props}
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            )}
          </FormField>

          <div className="flex justify-end">
            <Link
              href="/account/forgot-password"
              className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" loading={isLoginPending}>
            Sign in
          </Button>
          </form>
        </div>
      ) : (
        <div
          id="account-panel-signup"
          role="tabpanel"
          aria-labelledby="account-tab-signup"
        >
          <form action={signUpAction} className="space-y-4">
            <input type="hidden" name="next" value={nextPath} />
            <FormField label="Full name" htmlFor="account-signup-name">
              {(props) => (
                <Input
                  {...props}
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="Aditi Rao"
                />
              )}
            </FormField>

            <FormField label="Email address" htmlFor="account-signup-email">
              {(props) => (
                <Input
                  {...props}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                />
              )}
            </FormField>

            <FormField
              label="Password"
              htmlFor="account-signup-password"
              hint="At least 8 characters."
            >
              {(props) => (
                <Input
                  {...props}
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              )}
            </FormField>

            <Button type="submit" className="w-full" loading={isSignUpPending}>
              Create account
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
