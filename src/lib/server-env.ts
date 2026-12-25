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
