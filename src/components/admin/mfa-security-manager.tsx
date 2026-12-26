"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  disableTotpAction,
  enrollTotpAction,
  verifyAndEnableTotpAction,
} from "@/lib/auth/mfa-actions";

export interface MfaSecurityManagerProps {
  enrolledFactorId: string | null;
  mfaRequiredInDb: boolean;
}

export function MfaSecurityManager({
  enrolledFactorId,
  mfaRequiredInDb,
}: MfaSecurityManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [setup, setSetup] = React.useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = React.useState("");

  const handleStartSetup = () => {
    setError(null);
    startTransition(async () => {
      const result = await enrollTotpAction();
      if (!result.ok || !result.factorId || !result.qrCode || !result.secret) {
        setError(result.error ?? "Could not start 2FA setup.");
        return;
      }
      setSetup({
        factorId: result.factorId,
        qrCode: result.qrCode,
        secret: result.secret,
      });
    });
  };

  const handleVerifyEnable = (event: React.FormEvent) => {
    event.preventDefault();
    if (!setup) return;
    setError(null);
    startTransition(async () => {
      const result = await verifyAndEnableTotpAction(setup.factorId, code);
      if (!result.ok) {
        setError(result.error ?? "Verification failed.");
        return;
      }
      toast.success(result.message ?? "2FA enabled.");
      setSetup(null);
      setCode("");
      router.refresh();
    });
  };

  const handleDisable = () => {
    if (!enrolledFactorId) return;
    setError(null);
    startTransition(async () => {
      const result = await disableTotpAction(enrolledFactorId);
      if (!result.ok) {
        setError(result.error ?? "Could not disable 2FA.");
        return;
      }
      toast.success(result.message ?? "2FA disabled.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
        >
          {error}
        </div>
      )}

      <section className="space-y-4 rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          {enrolledFactorId && mfaRequiredInDb ? (
            <>
              <ShieldCheck className="size-5 text-success" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold text-primary">
                Authenticator 2FA is active
              </h2>
              <Badge variant="eco">Enforced in DB</Badge>
            </>
          ) : (
            <>
              <ShieldOff className="size-5 text-muted-foreground" aria-hidden="true" />
              <h2 className="font-heading text-lg font-semibold text-primary">
                Authenticator 2FA (optional)
              </h2>
              <Badge variant="handmade">Off</Badge>
            </>
          )}
        </div>

        <p className="text-sm text-muted-foreground">
          Protect your admin account with a 6-digit code from an authenticator app (Google
          Authenticator, Authy, 1Password, or Apple Passwords). When enabled, database policies also
          require a verified 2FA session for every admin read and write.
        </p>

        {enrolledFactorId && mfaRequiredInDb ? (
          <Button type="button" variant="outline" disabled={isPending} onClick={handleDisable}>
            Disable 2FA
          </Button>
        ) : setup ? (
          <form onSubmit={handleVerifyEnable} className="space-y-4 border-t border-border pt-4">
            <p className="text-sm font-medium text-foreground">
              1. Scan this QR code in your authenticator app:
            </p>
            <div className="w-fit rounded-md border border-border bg-card p-3">
              <Image
                src={setup.qrCode}
                alt="Authenticator app QR code"
                width={192}
                height={192}
                unoptimized
                className="size-48"
              />
            </div>
            <p className="break-all text-xs text-muted-foreground">
              Manual key: <code className="font-mono font-semibold text-foreground">{setup.secret}</code>
            </p>
            <FormField label="2. Enter the 6-digit code" htmlFor="mfa-setup-code">
              {(props) => (
                <Input
                  {...props}
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                />
              )}
            </FormField>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={isPending}>
                Verify and enable 2FA
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => {
                  setSetup(null);
                  setCode("");
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <Button type="button" disabled={isPending} onClick={handleStartSetup}>
            Set up authenticator app
          </Button>
        )}
      </section>

      <section className="space-y-2 rounded-lg border border-border bg-card p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-primary">
          Recovery if you lose your phone
        </h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            Open <strong>Supabase Dashboard → Authentication → Users</strong>, select your admin
            account, and remove the enrolled TOTP factor.
          </li>
          <li>
            In <strong>Supabase Dashboard → SQL Editor</strong>, run:{" "}
            <code className="break-all font-mono text-xs text-foreground">
              update public.admin_users set mfa_required = false where email = &apos;YOUR_EMAIL&apos;;
            </code>
          </li>
          <li>Sign in normally and enroll a new authenticator app on this page.</li>
        </ol>
      </section>
    </div>
  );
}
