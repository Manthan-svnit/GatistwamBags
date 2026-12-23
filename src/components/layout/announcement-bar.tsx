"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { announcements } from "@/config/site";

export interface AnnouncementBarProps {
  messages?: string[];
}

const ROTATE_INTERVAL_MS = 5000;

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function AnnouncementBar({ messages = announcements }: AnnouncementBarProps) {
  const [index, setIndex] = React.useState(0);
  const [isHovered, setIsHovered] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const reducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  const count = messages.length;
  const safeIndex = count > 0 ? index % count : 0;

  React.useEffect(() => {
    if (count <= 1 || isHovered || isFocused || reducedMotion) {
      return;
    }

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, ROTATE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [count, isHovered, isFocused, reducedMotion]);

  if (count === 0) {
    return null;
  }

  const goPrevious = () => {
    setIndex((current) => (current - 1 + count) % count);
  };

  const goNext = () => {
    setIndex((current) => (current + 1) % count);
  };

  return (
    <div
      role="region"
      aria-label="Announcements"
      className="bg-primary text-sm text-primary-foreground"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsFocused(false);
        }
      }}
    >
      <div className="mx-auto flex min-h-11 max-w-7xl items-center justify-between gap-2 px-2 sm:px-4">
        {count > 1 ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Previous announcement"
            onClick={goPrevious}
            className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:ring-primary-foreground focus-visible:ring-offset-primary"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <span className="size-11 shrink-0" aria-hidden="true" />
        )}

        <p aria-live="polite" className="flex-1 px-2 py-2 text-center font-medium">
          {messages[safeIndex]}
        </p>

        {count > 1 ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Next announcement"
            onClick={goNext}
            className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:ring-primary-foreground focus-visible:ring-offset-primary"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <span className="size-11 shrink-0" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
