import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SectionProps {
  id?: string;
  tone?: "default" | "tint";
  className?: string;
  children: ReactNode;
}

export function Section({ id, tone = "default", className, children }: SectionProps) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-20 py-12 md:py-20",
        tone === "tint" && "bg-secondary",
        className,
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}
