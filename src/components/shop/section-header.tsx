import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "View all",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center gap-2 text-center sm:px-28",
        className,
      )}
    >
      <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-tight text-primary lg:text-[36px]">
        {title}
      </h2>
      {subtitle && <p className="max-w-xl text-sm text-muted-foreground sm:text-base">{subtitle}</p>}
      {href && (
        <Link
          href={href}
          className="inline-flex min-h-11 items-center gap-1 rounded-sm px-2 text-sm font-semibold text-primary underline-offset-4 transition-colors hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:absolute sm:top-1/2 sm:right-0 sm:-translate-y-1/2"
        >
          <span>{linkLabel}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
