import Link from "next/link";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

export interface LogoProps {
  className?: string;
}

// Replace with the SVG logo when the client supplies it.
export function Logo({ className }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="Gatistwam home"
      className={cn(
        "inline-flex min-h-11 items-center rounded-sm font-heading text-xl font-bold tracking-tight text-primary transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
        className,
      )}
    >
      {siteConfig.name}
    </Link>
  );
}
