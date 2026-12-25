"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  signInWithGoogleAction,
  signInWithPasswordAction,
  type LoginActionState,
} from "@/lib/auth/actions";

export interface AdminLoginFormProps {
  nextPath: string;
  initialError?: string;
}

const initialState: LoginActionState = {};

export function AdminLoginForm({ nextPath, initialError }: AdminLoginFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    signInWithPasswordAction,
    initialState,
  );

  const errorMessage = state.error ?? initialError;

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {errorMessage}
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

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />

        <FormField label="Email address" htmlFor="admin-email">
          {(controlProps) => (
            <Input
              {...controlProps}
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          )}
        </FormField>

        <FormField label="Password" htmlFor="admin-password">
          {(controlProps) => (
            <Input
              {...controlProps}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          )}
        </FormField>

        <Button type="submit" className="w-full" loading={isPending}>
          Sign in
        </Button>
      </form>
    </div>
  );
}
