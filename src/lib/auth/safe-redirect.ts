const INTERNAL_BASE = "https://internal.local";

export function getSafeRedirectPath(raw: string | null | undefined, fallback = "/admin"): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Reject non-relative paths, protocol-relative URLs, backslashes, and control characters
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\r\n\t]/.test(trimmed) ||
    trimmed.includes("://")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, INTERNAL_BASE);
    if (parsed.origin !== INTERNAL_BASE) {
      return fallback;
    }

    const pathWithQuery = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    // Prevent login/auth redirect loops
    if (parsed.pathname === "/admin/login" || parsed.pathname.startsWith("/auth/")) {
      return fallback;
    }

    return pathWithQuery;
  } catch {
    return fallback;
  }
}
