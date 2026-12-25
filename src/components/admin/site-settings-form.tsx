"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AdminSiteSettingsValues } from "@/lib/admin/content";
import { saveSiteSettingsAction } from "@/lib/admin/content-actions";

export interface SiteSettingsFormProps {
  initialValues: AdminSiteSettingsValues;
}

export function SiteSettingsForm({ initialValues }: SiteSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [values, setValues] = React.useState<AdminSiteSettingsValues>(initialValues);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const update = (key: keyof AdminSiteSettingsValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveSiteSettingsAction({ ...values });
      if (!result.ok) {
        setFormError(result.error ?? "Could not save settings.");
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }
      toast.success(result.message ?? "Settings saved.");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
        >
          {formError}
        </div>
      )}

      <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
        <h2 className="font-heading text-lg font-semibold text-primary">Footer &amp; brand info</h2>
        <FormField label="Tagline" htmlFor="set-tagline" error={fieldErrors.tagline}>
          {(props) => (
            <Input {...props} value={values.tagline} onChange={(e) => update("tagline", e.target.value)} />
          )}
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Business name" htmlFor="set-biz" error={fieldErrors.business_name}>
            {(props) => (
              <Input
                {...props}
                value={values.business_name}
                onChange={(e) => update("business_name", e.target.value)}
              />
            )}
          </FormField>
          <FormField label="GSTIN" htmlFor="set-gstin" error={fieldErrors.gstin}>
            {(props) => (
              <Input {...props} value={values.gstin} onChange={(e) => update("gstin", e.target.value)} />
            )}
          </FormField>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
        <h2 className="font-heading text-lg font-semibold text-primary">Contact &amp; WhatsApp</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Support email" htmlFor="set-email" error={fieldErrors.email}>
            {(props) => (
              <Input
                {...props}
                type="email"
                value={values.email}
                onChange={(e) => update("email", e.target.value)}
              />
            )}
          </FormField>
          <FormField label="Phone" htmlFor="set-phone" error={fieldErrors.phone}>
            {(props) => (
              <Input {...props} value={values.phone} onChange={(e) => update("phone", e.target.value)} />
            )}
          </FormField>
        </div>
        <FormField label="Address" htmlFor="set-address" error={fieldErrors.address}>
          {(props) => (
            <Textarea
              {...props}
              className="min-h-20"
              value={values.address}
              onChange={(e) => update("address", e.target.value)}
            />
          )}
        </FormField>
        <FormField label="Support hours" htmlFor="set-hours" error={fieldErrors.support_hours}>
          {(props) => (
            <Input
              {...props}
              value={values.support_hours}
              onChange={(e) => update("support_hours", e.target.value)}
              placeholder="Mon–Sat, 10 AM – 6 PM IST"
            />
          )}
        </FormField>
        <FormField
          label="Default WhatsApp greeting"
          htmlFor="set-wa"
          hint="Used by the floating WhatsApp chat button."
          error={fieldErrors.whatsapp_message}
        >
          {(props) => (
            <Input
              {...props}
              value={values.whatsapp_message}
              onChange={(e) => update("whatsapp_message", e.target.value)}
            />
          )}
        </FormField>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
        <h2 className="font-heading text-lg font-semibold text-primary">Shipping</h2>
        <FormField
          label="Standard shipping fee (₹)"
          htmlFor="set-shipping-fee"
          hint="Orders of ₹999 or more ship free. Leave blank to block checkout below ₹999."
          error={fieldErrors.shipping_fee_rupees}
        >
          {(props) => (
            <Input
              {...props}
              type="text"
              inputMode="decimal"
              value={values.shipping_fee_rupees}
              onChange={(e) => update("shipping_fee_rupees", e.target.value)}
              placeholder="e.g. 60.00"
            />
          )}
        </FormField>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
        <h2 className="font-heading text-lg font-semibold text-primary">Social links</h2>
        <p className="text-xs text-muted-foreground">Leave blank to hide a link from the footer.</p>
        <FormField label="Instagram URL" htmlFor="set-ig" error={fieldErrors.social_instagram}>
          {(props) => (
            <Input
              {...props}
              type="url"
              value={values.social_instagram}
              onChange={(e) => update("social_instagram", e.target.value)}
              placeholder="https://instagram.com/..."
            />
          )}
        </FormField>
        <FormField label="Facebook URL" htmlFor="set-fb" error={fieldErrors.social_facebook}>
          {(props) => (
            <Input
              {...props}
              type="url"
              value={values.social_facebook}
              onChange={(e) => update("social_facebook", e.target.value)}
              placeholder="https://facebook.com/..."
            />
          )}
        </FormField>
        <FormField label="Pinterest URL" htmlFor="set-pin" error={fieldErrors.social_pinterest}>
          {(props) => (
            <Input
              {...props}
              type="url"
              value={values.social_pinterest}
              onChange={(e) => update("social_pinterest", e.target.value)}
              placeholder="https://pinterest.com/..."
            />
          )}
        </FormField>
      </section>

      <div className="flex justify-end">
        <Button type="submit" loading={isPending}>
          Save settings
        </Button>
      </div>
    </form>
  );
}
