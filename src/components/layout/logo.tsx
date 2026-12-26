import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  variant?: "header" | "footer";
}

export function Logo({ className, variant = "header" }: LogoProps) {
  const isFooter = variant === "footer";

  return (
    <Link
      href="/"
      aria-label="Gatistwam home"
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-sm font-heading font-bold tracking-tight text-primary transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none sm:gap-2",
        isFooter ? "text-xl" : "text-base sm:text-xl",
        className,
      )}
    >
      <Image
        src="/brand/logo-icon.svg"
        alt=""
        width={32}
        height={32}
        unoptimized
        className={cn(
          "shrink-0 object-contain",
          isFooter ? "size-8" : "size-6 sm:size-8",
        )}
      />
      <span className={cn(!isFooter && "hidden min-[360px]:inline")}>{siteConfig.name}</span>
    </Link>
  );
}
