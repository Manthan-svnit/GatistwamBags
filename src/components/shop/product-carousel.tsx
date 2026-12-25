"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";

export interface ProductCarouselProps {
  products: Product[];
  label: string;
  variant?: "standard" | "compact";
  priorityCount?: number;
  className?: string;
}

export function ProductCarousel({
  products,
  label,
  variant = "standard",
  priorityCount = 0,
  className,
}: ProductCarouselProps) {
  const trackRef = React.useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = React.useState(true);
  const [atEnd, setAtEnd] = React.useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  const updateScrollBounds = React.useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    setAtStart(track.scrollLeft <= 1);
    setAtEnd(maxScroll <= 1 || track.scrollLeft >= maxScroll - 1);
  }, []);

  React.useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    updateScrollBounds();

    const handleScroll = () => updateScrollBounds();
    track.addEventListener("scroll", handleScroll, { passive: true });

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScrollBounds);
      observer.observe(track);
    } else {
      window.addEventListener("resize", updateScrollBounds);
    }

    return () => {
      track.removeEventListener("scroll", handleScroll);
      if (observer) {
        observer.disconnect();
      } else {
        window.removeEventListener("resize", updateScrollBounds);
      }
    };
  }, [updateScrollBounds, products.length]);

  const scrollByDirection = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;

    track.scrollBy({
      left: direction * track.clientWidth * 0.9,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollByDirection(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollByDirection(1);
    }
  };

  if (products.length === 0) {
    return null;
  }

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("relative", className)}
    >
      <ul
        ref={trackRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:scroll-auto sm:mx-0 sm:gap-4 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product, index) => (
          <li
            key={product.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${products.length}`}
            className="shrink-0 basis-[45%] snap-start sm:basis-[32%] lg:basis-[calc(25%-18px)]"
          >
            <ProductCard product={product} variant={variant} priority={index < priorityCount} />
          </li>
        ))}
      </ul>

      {products.length > 1 && (
        <>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous products"
            disabled={atStart}
            onClick={() => scrollByDirection(-1)}
            className="absolute top-1/2 left-2 z-20 hidden -translate-y-1/2 rounded-full bg-card/95 shadow-sm md:inline-flex"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next products"
            disabled={atEnd}
            onClick={() => scrollByDirection(1)}
            className="absolute top-1/2 right-2 z-20 hidden -translate-y-1/2 rounded-full bg-card/95 shadow-sm md:inline-flex"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </Button>
        </>
      )}
    </section>
  );
}
