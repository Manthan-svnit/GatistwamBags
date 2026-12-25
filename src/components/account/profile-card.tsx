"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signOutAction } from "@/lib/auth/actions";
import {
  formatIndianPhone,
  INDIAN_STATES,
  type CustomerProfile,
} from "@/lib/auth/profile";
import { updateProfileAction, type ProfileActionState } from "@/lib/auth/profile-actions";

export interface ProfileCardProps {
  email: string;
  initialProfile: CustomerProfile;
  adminRole?: "owner" | "admin" | null;
  initialMessage?: string;
}

const selectClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

const initialState: ProfileActionState = {};

function formatAddress(profile: CustomerProfile): string | null {
  const lines = [
    profile.addressLine1,
    profile.addressLine2,
    [profile.city, profile.state].filter(Boolean).join(", "),
    profile.pinCode ? `PIN ${profile.pinCode}` : null,
  ].filter((part): part is string => Boolean(part && part.trim().length > 0));

  return lines.length > 0 ? lines.join("\n") : null;
}

export function ProfileCard({
  email,
  initialProfile,
  adminRole = null,
  initialMessage,
}: ProfileCardProps) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [actionState, setActionState] = React.useState<ProfileActionState>(initialState);

  const [fullName, setFullName] = React.useState(initialProfile.fullName);
  const [phone, setPhone] = React.useState(initialProfile.phone ?? "");
  const [addressLine1, setAddressLine1] = React.useState(initialProfile.addressLine1 ?? "");
  const [addressLine2, setAddressLine2] = React.useState(initialProfile.addressLine2 ?? "");
  const [city, setCity] = React.useState(initialProfile.city ?? "");
  const [stateName, setStateName] = React.useState(initialProfile.state ?? "");
  const [pinCode, setPinCode] = React.useState(initialProfile.pinCode ?? "");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setActionState({});

    startTransition(async () => {
      const result = await updateProfileAction({}, formData);
      setActionState(result);
      if (result.ok) {
        toast.success(result.message ?? "Profile updated.");
        setEditing(false);
        router.refresh();
      }
    });
  };

  const handleCancel = () => {
    setFullName(initialProfile.fullName);
    setPhone(initialProfile.phone ?? "");
    setAddressLine1(initialProfile.addressLine1 ?? "");
    setAddressLine2(initialProfile.addressLine2 ?? "");
    setCity(initialProfile.city ?? "");
    setStateName(initialProfile.state ?? "");
    setPinCode(initialProfile.pinCode ?? "");
    setActionState({});
    setEditing(false);
  };

  const formattedAddress = formatAddress(initialProfile);
  const fieldErrors = actionState.fieldErrors ?? {};

  return (
    <section className="space-y-6 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-8">
      <div className="space-y-2 text-center">
        <h2 className="font-heading text-2xl font-semibold text-primary">
          {initialProfile.fullName ? `Welcome, ${initialProfile.fullName}` : "Welcome back"}
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
          <span className="break-all">{email}</span>
          <Badge variant={adminRole ? "new" : "handmade"}>
            {adminRole ?? "Customer"}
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
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {actionState.error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive"
            >
              {actionState.error}
            </div>
          )}

          <FormField label="Full name" htmlFor="profile-name" error={fieldErrors.fullName}>
            {(props) => (
              <Input
                {...props}
                name="fullName"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            )}
          </FormField>

          <FormField
            label="Email address"
            htmlFor="profile-email-readonly"
            hint="Read-only. Managed by your sign-in method."
          >
            {(props) => (
              <Input {...props} type="email" value={email} readOnly disabled />
            )}
          </FormField>

          <FormField
            label="Mobile number"
            htmlFor="profile-phone"
            hint="10-digit Indian mobile number (optional)."
            error={fieldErrors.phone}
          >
            {(props) => (
              <Input
                {...props}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            )}
          </FormField>

          <div className="space-y-4 border-t border-border pt-4">
            <h3 className="font-heading text-base font-semibold text-primary">
              Delivery address
            </h3>

            <FormField
              label="Address line 1"
              htmlFor="profile-addr1"
              error={fieldErrors.addressLine1}
            >
              {(props) => (
                <Input
                  {...props}
                  name="addressLine1"
                  autoComplete="address-line1"
                  placeholder="House / flat no., building, street"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                />
              )}
            </FormField>

            <FormField
              label="Address line 2 (optional)"
              htmlFor="profile-addr2"
              error={fieldErrors.addressLine2}
            >
              {(props) => (
                <Input
                  {...props}
                  name="addressLine2"
                  autoComplete="address-line2"
                  placeholder="Area, landmark"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                />
              )}
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="City" htmlFor="profile-city" error={fieldErrors.city}>
                {(props) => (
                  <Input
                    {...props}
                    name="city"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                )}
              </FormField>

              <FormField
                label="PIN code"
                htmlFor="profile-pin"
                hint="6-digit Indian PIN code."
                error={fieldErrors.pinCode}
              >
                {(props) => (
                  <Input
                    {...props}
                    name="pinCode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    placeholder="380001"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                )}
              </FormField>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-state">State / Union Territory</Label>
              <select
                id="profile-state"
                name="state"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className={selectClassName}
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {fieldErrors.state && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.state}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={isPending}>
              Save profile
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <dl className="divide-y divide-border rounded-md border border-border bg-background text-sm">
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <dt className="text-xs font-medium text-muted-foreground">Name</dt>
              <dd className="break-words font-medium text-foreground">
                {initialProfile.fullName || "Not added yet"}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <dt className="text-xs font-medium text-muted-foreground">Email</dt>
              <dd className="break-all font-medium text-foreground">{email}</dd>
            </div>
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <dt className="text-xs font-medium text-muted-foreground">Mobile number</dt>
              <dd className="font-medium text-foreground">
                {initialProfile.phone ? formatIndianPhone(initialProfile.phone) : "Not added yet"}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 px-4 py-3">
              <dt className="text-xs font-medium text-muted-foreground">Delivery address</dt>
              <dd className="whitespace-pre-line break-words font-medium text-foreground">
                {formattedAddress ?? "Not added yet"}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3">
            <Button type="button" variant="outline" className="w-full" onClick={() => setEditing(true)}>
              <Pencil className="size-4" aria-hidden="true" />
              <span>Edit profile</span>
            </Button>
            {adminRole && (
              <Button asChild className="w-full">
                <Link href="/admin">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  <span>Admin panel</span>
                </Link>
              </Button>
            )}
            <form action={signOutAction}>
              <input type="hidden" name="next" value="/account" />
              <Button type="submit" variant="ghost" className="w-full">
                <LogOut className="size-4" aria-hidden="true" />
                <span>Log out</span>
              </Button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
