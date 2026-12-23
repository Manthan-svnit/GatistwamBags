"use client";

import Link from "next/link";
import "./globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 text-center text-foreground">
        <div role="alert" className="max-w-md space-y-4">
          <h1 className="font-heading text-3xl font-bold text-primary">Something went wrong</h1>
          <p className="text-sm text-muted-foreground">
            The site ran into an unexpected error. Please try again or return to the home page.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-md border border-primary bg-card px-5 text-sm font-semibold text-primary"
            >
              Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
