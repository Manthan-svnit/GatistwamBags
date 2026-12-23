import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const starSizeClasses = {
  sm: "size-3.5",
  md: "size-4",
} as const;

export interface StarsProps {
  rating?: number;
  count?: number;
  size?: keyof typeof starSizeClasses;
  className?: string;
}

export function Stars({ rating, count, size = "md", className }: StarsProps) {
  const hasRating = typeof rating === "number" && rating > 0;
  const hasCount = typeof count === "number" && count > 0;

  if (!hasRating && !hasCount) {
    return null;
  }

  const clamped = Math.min(5, Math.max(0, rating ?? 0));
  const rounded = Math.round(clamped * 2) / 2;
  const iconClass = starSizeClasses[size];

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        role="img"
        aria-label={`Rated ${rounded} out of 5`}
        className="inline-flex items-center gap-0.5"
      >
        {[1, 2, 3, 4, 5].map((index) => {
          const isFull = rounded >= index;
          const isHalf = !isFull && rounded >= index - 0.5;

          if (isFull) {
            return (
              <Star
                key={index}
                aria-hidden="true"
                className={cn(iconClass, "fill-current text-brand")}
              />
            );
          }

          if (isHalf) {
            return (
              <span key={index} aria-hidden="true" className={cn("relative inline-flex", iconClass)}>
                <Star className={cn(iconClass, "text-border")} />
                <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden">
                  <Star className={cn(iconClass, "fill-current text-brand")} />
                </span>
              </span>
            );
          }

          return <Star key={index} aria-hidden="true" className={cn(iconClass, "text-border")} />;
        })}
      </span>
      {typeof count === "number" && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </div>
  );
}
