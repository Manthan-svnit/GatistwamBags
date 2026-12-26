"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { verifyMfaChallengeAction } from "@/lib/auth/mfa-actions";

export interface MfaVerifyFormProps {
  factorId: string;
  nextPath: string;
}

export function MfaVerifyForm({ factorId, nextPath }: MfaVerifyFormProps) {
  const [isPending, startTransition] = React.useTransition();
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await verifyMfaChallengeAction(factorId, code, nextPath);
      if (result && !result.ok) {
        setError(result.error ?? "Invalid code.");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          {error}
        </div>
      )}

      <FormField label="6-digit authenticator code" htmlFor="mfa-verify-code">
        {(props) => (
          <Input
            {...props}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="123456"
          />
        )}
      </FormField>

      <Button type="submit" className="w-full" loading={isPending}>
        Verify and continue
      </Button>
    </form>
  );
}
