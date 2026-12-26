import { z } from "zod";

// Server-only environment validation. Never import this module into client components
// and never expose SUPABASE_SERVICE_ROLE_KEY or Cloudinary secrets in src/.
// (The `server-only` package is not installed; keeping this helper strictly in server
// paths avoids adding an extra dependency.)

const httpUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid HTTP or HTTPS URL")
  .refine((value) => value.startsWith("http://") || value.startsWith("https://"), {
    message: "Must be a valid HTTP or HTTPS URL",
  });

const supabaseConfigSchema = z.object({
  SUPABASE_URL: httpUrlSchema,
  SUPABASE_ANON_KEY: z.string().trim().min(1, "SUPABASE_ANON_KEY is required"),
});

export type CatalogSourceMode = "sample" | "supabase";

export type ServerEnv =
  | {
      CATALOG_SOURCE: "sample";
      SUPABASE_URL?: string;
      SUPABASE_ANON_KEY?: string;
    }
  | {
      CATALOG_SOURCE: "supabase";
      SUPABASE_URL: string;
      SUPABASE_ANON_KEY: string;
    };

export function readCatalogSource(sourceEnv: Record<string, string | undefined> = process.env): CatalogSourceMode {
  return sourceEnv.CATALOG_SOURCE === "supabase" ? "supabase" : "sample";
}

export function getSupabaseAuthEnv(
  sourceEnv: Record<string, string | undefined> = process.env,
): { SUPABASE_URL: string; SUPABASE_ANON_KEY: string } {
  return supabaseConfigSchema.parse({
    SUPABASE_URL: sourceEnv.SUPABASE_URL,
    SUPABASE_ANON_KEY: sourceEnv.SUPABASE_ANON_KEY,
  });
}

const cloudinaryConfigSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1, "CLOUDINARY_CLOUD_NAME is required"),
  CLOUDINARY_API_KEY: z.string().trim().min(1, "CLOUDINARY_API_KEY is required"),
  CLOUDINARY_API_SECRET: z.string().trim().min(1, "CLOUDINARY_API_SECRET is required"),
});

export function getCloudinaryEnv(
  sourceEnv: Record<string, string | undefined> = process.env,
): {
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
} {
  return cloudinaryConfigSchema.parse({
    CLOUDINARY_CLOUD_NAME: sourceEnv.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: sourceEnv.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: sourceEnv.CLOUDINARY_API_SECRET,
  });
}

export function getServerEnv(sourceEnv: Record<string, string | undefined> = process.env): ServerEnv {
  const mode = readCatalogSource(sourceEnv);

  if (mode !== "supabase") {
    return {
      CATALOG_SOURCE: "sample",
    };
  }

  const parsed = getSupabaseAuthEnv(sourceEnv);

  return {
    CATALOG_SOURCE: "supabase",
    SUPABASE_URL: parsed.SUPABASE_URL,
    SUPABASE_ANON_KEY: parsed.SUPABASE_ANON_KEY,
  };
}

export interface ResendEmailEnv {
  RESEND_API_KEY: string;
  ORDER_EMAIL_FROM: string;
  ORDER_ALERT_EMAIL: string;
}

/**
 * Returns Resend email config when all 3 server-only env vars are set, or null
 * so missing email config skips sending cleanly instead of breaking orders.
 */
export function getResendEnv(
  sourceEnv: Record<string, string | undefined> = process.env,
): ResendEmailEnv | null {
  const apiKey = sourceEnv.RESEND_API_KEY?.trim();
  const from = sourceEnv.ORDER_EMAIL_FROM?.trim();
  const alertTo = sourceEnv.ORDER_ALERT_EMAIL?.trim();
  if (!apiKey || !from || !alertTo) {
    return null;
  }
  return {
    RESEND_API_KEY: apiKey,
    ORDER_EMAIL_FROM: from,
    ORDER_ALERT_EMAIL: alertTo,
  };
}

export function getTurnstileSecretKey(
  sourceEnv: Record<string, string | undefined> = process.env,
): string | null {
  const key = sourceEnv.TURNSTILE_SECRET_KEY?.trim();
  return key && key.length > 0 ? key : null;
}
