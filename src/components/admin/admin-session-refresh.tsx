"use client";

import * as React from "react";

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

// Refreshes the Supabase session cookie via a Route Handler (POST /auth/refresh)
// so /admin stays signed in cleanly on OpenNext Cloudflare Workers without proxy.ts.
export function AdminSessionRefresh() {
  React.useEffect(() => {
    let active = true;

    const refresh = () => {
      if (!active || document.visibilityState === "hidden") return;
      void fetch("/auth/refresh", { method: "POST", credentials: "same-origin" }).catch(() => {
        // Ignore transient network errors; server guards re-check auth on every admin request.
      });
    };

    const intervalId = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    window.addEventListener("focus", refresh);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return null;
}
