"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error.digest);
  }, [error.digest]);

  return (
    <div
      role="alert"
      className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-4 py-16 text-center"
    >
      <h1 className="font-heading text-3xl font-bold text-primary">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">
        We hit an unexpected issue while loading this page. Please try again.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Go to home page</Link>
        </Button>
      </div>
    </div>
  );
}
