import { z } from "zod";

// Server-only secrets (Supabase, Razorpay, Cloudinary) get their own server-only file in Phase 3. Never put secrets in NEXT_PUBLIC_ variables.
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

export const env = publicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});
