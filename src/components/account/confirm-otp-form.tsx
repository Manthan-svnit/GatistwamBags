"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { confirmEmailOtpAction, type LoginActionState } from "@/lib/auth/actions";

export interface ConfirmOtpFormProps {
  tokenHash: string;
  type: "signup" | "email" | "recovery";
  nextPath?: string;
}

const initialState: LoginActionState = {};

export function ConfirmOtpForm({ tokenHash, type, nextPath }: ConfirmOtpFormProps) {
  const [state, formAction, isPending] = React.useActionState(confirmEmailOtpAction, initialState);
  const isRecovery = type === "recovery";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      {nextPath && <input type="hidden" name="next" value={nextPath} />}

      {state.error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {state.error}
        </div>
      )}

      <Button type="submit" className="w-full" loading={isPending}>
        {isRecovery ? "Continue to reset password" : "Confirm email address"}
      </Button>

      {state.error && (
        <div className="flex flex-wrap justify-center gap-3 text-sm">
          <Link
            href={isRecovery ? "/account/forgot-password" : "/account"}
            className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline underline-offset-4 hover:text-brand focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {isRecovery ? "Request a new reset link" : "Go to sign in"}
          </Link>
        </div>
      )}
    </form>
  );
}
