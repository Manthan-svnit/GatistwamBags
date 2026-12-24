import { env } from "@/lib/env";

export function getSiteUrl(): string {
  return env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
}

export function isIndexableSite(): boolean {
  const { hostname } = new URL(getSiteUrl());
  const normalized = hostname.toLowerCase();

  if (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "example.com" ||
    normalized.endsWith(".workers.dev")
  ) {
    return false;
  }

  return true;
}
