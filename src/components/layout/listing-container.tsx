import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ListingContainerProps {
  children: ReactNode;
  className?: string;
}

export function ListingContainer({ children, className }: ListingContainerProps) {
  return (
    <div className={cn("mx-auto w-full max-w-[1480px] px-4 sm:px-6 lg:px-8 2xl:px-10", className)}>
      {children}
    </div>
  );
}
