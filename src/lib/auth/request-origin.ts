export const AUTH_NEXT_COOKIE = "gtw_auth_next";

interface HeaderReader {
  get(name: string): string | null;
}

function parseOrigin(raw: string | null | undefined): URL | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed;
  } catch {
    return null;
  }
}

function isAllowedOrigin(
  candidate: URL,
  fallbackOrigin: URL,
  allowLocalhost: boolean,
): boolean {
  const host = candidate.hostname.toLowerCase();
  if (allowLocalhost && (host === "localhost" || host === "127.0.0.1")) {
    return true;
  }
  return candidate.origin === fallbackOrigin.origin;
}

export function resolveOAuthOrigin(
  headerStore: HeaderReader,
  fallbackSiteUrl: string,
  options?: { allowLocalhost?: boolean },
): string {
  const fallback = parseOrigin(fallbackSiteUrl) ?? new URL("http://localhost:3000");
  const allowLocalhost = options?.allowLocalhost ?? process.env.NODE_ENV !== "production";

  const originHeader = parseOrigin(headerStore.get("origin"));
  if (originHeader && isAllowedOrigin(originHeader, fallback, allowLocalhost)) {
    return originHeader.origin;
  }

  const forwardedHost = headerStore.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const proto =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : fallback.protocol.replace(":", "");
    const candidate = parseOrigin(`${proto}://${forwardedHost}`);
    if (candidate && isAllowedOrigin(candidate, fallback, allowLocalhost)) {
      return candidate.origin;
    }
  }

  const hostHeader = headerStore.get("host")?.split(",")[0]?.trim();
  if (hostHeader) {
    const proto =
      allowLocalhost && (hostHeader.startsWith("localhost") || hostHeader.startsWith("127.0.0.1"))
        ? "http"
        : fallback.protocol.replace(":", "");
    const candidate = parseOrigin(`${proto}://${hostHeader}`);
    if (candidate && isAllowedOrigin(candidate, fallback, allowLocalhost)) {
      return candidate.origin;
    }
  }

  return fallback.origin;
}
