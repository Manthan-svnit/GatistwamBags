"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  requestPasswordResetAction,
  updatePasswordAction,
  type LoginActionState,
} from "@/lib/auth/actions";

const initialState: LoginActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = React.useActionState(
    requestPasswordResetAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="rounded-md border border-success/40 bg-secondary px-3.5 py-2.5 text-sm font-medium text-foreground"
        >
          {state.success}
        </div>
      )}

      <FormField label="Email address" htmlFor="forgot-email">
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

      <Button type="submit" className="w-full" loading={isPending}>
        Send reset link
      </Button>

      <div className="text-center">
        <Link
          href="/account"
          className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Back to sign in
        </Link>
      </div>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, isPending] = React.useActionState(
    updatePasswordAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {state.error}
        </div>
      )}

      <FormField
        label="New password"
        htmlFor="reset-password"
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

      <FormField label="Confirm new password" htmlFor="reset-confirm-password">
        {(props) => (
          <Input
            {...props}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        )}
      </FormField>

      <Button type="submit" className="w-full" loading={isPending}>
        Update password
      </Button>
    </form>
  );
}
