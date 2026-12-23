import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "size-4",
  md: "size-6",
} as const;

export interface SpinnerProps extends Omit<React.ComponentProps<"svg">, "size"> {
  size?: keyof typeof sizeClasses;
  label?: string;
}

export function Spinner({ size = "md", label, className, ...props }: SpinnerProps) {
  const icon = (
    <Loader2
      aria-hidden="true"
      className={cn("animate-spin motion-reduce:animate-none", sizeClasses[size], className)}
      {...props}
    />
  );

  if (!label) {
    return icon;
  }

  return (
    <span role="status" className="inline-flex items-center">
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  );
}
