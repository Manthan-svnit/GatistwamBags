"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HeroSlide } from "@/config/home";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

export interface HeroSliderProps {
  slides: HeroSlide[];
  className?: string;
}

const AUTOPLAY_INTERVAL_MS = 6000;

export function HeroSlider({ slides, className }: HeroSliderProps) {
  const trackRef = React.useRef<HTMLUListElement>(null);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  const total = slides.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;

  const goToSlide = React.useCallback(
    (nextIndex: number) => {
      if (total === 0) return;
      const wrapped = (nextIndex + total) % total;
      setActiveIndex(wrapped);

      const track = trackRef.current;
      if (track && typeof track.scrollTo === "function") {
        track.scrollTo({
          left: wrapped * track.clientWidth,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }
    },
    [total, prefersReducedMotion],
  );

  React.useEffect(() => {
    if (total <= 1 || isPaused || isHovered || isFocused || prefersReducedMotion) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => {
        const next = (current + 1) % total;
        const track = trackRef.current;
        if (track && typeof track.scrollTo === "function") {
          track.scrollTo({
            left: next * track.clientWidth,
            behavior: "smooth",
          });
        }
        return next;
      });
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [total, isPaused, isHovered, isFocused, prefersReducedMotion]);

  React.useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const handleScroll = () => {
      if (track.clientWidth <= 0) return;
      const next = Math.round(track.scrollLeft / track.clientWidth);
      if (next >= 0 && next < total) {
        setActiveIndex(next);
      }
    };

    track.addEventListener("scroll", handleScroll, { passive: true });
    return () => track.removeEventListener("scroll", handleScroll);
  }, [total]);

  if (total === 0) {
    return null;
  }

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className={cn("bg-background", className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsFocused(false);
        }
      }}
    >
      <div data-testid="hero-viewport" className="relative overflow-hidden">
        <ul
          ref={trackRef}
          className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, index) => {
            const isActive = index === safeIndex;
            const isFirst = index === 0;
            const objectPosition = slide.focus ?? "center";
            const mobileSrc = slide.mobileImage.trim() || "/placeholders/hero-mobile-placeholder.svg";
            const desktopSrc = slide.desktopImage.trim() || "/placeholders/hero-placeholder.svg";

            return (
              <li
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${total}`}
                aria-hidden={!isActive}
                className="relative w-full shrink-0 snap-start"
              >
                {/* Mobile layout: 4:3 image above content panel */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted lg:hidden">
                  <Image
                    src={mobileSrc}
                    alt={slide.imageAlt}
                    fill
                    sizes="100vw"
                    priority={isFirst}
                    loading={isFirst ? undefined : "lazy"}
                    unoptimized={mobileSrc.endsWith(".svg")}
                    style={{ objectPosition }}
                    className="object-cover"
                  />
                </div>

                {/* Desktop full-bleed background with height-capped frame */}
                <div className="relative hidden lg:block lg:h-[clamp(420px,62svh,620px)] lg:w-full lg:overflow-hidden lg:bg-muted">
                  <Image
                    src={desktopSrc}
                    alt={slide.imageAlt}
                    fill
                    sizes="100vw"
                    priority={isFirst}
                    loading={isFirst ? undefined : "lazy"}
                    unoptimized={desktopSrc.endsWith(".svg")}
                    style={{ objectPosition }}
                    className="object-cover"
                  />
                  <div className="absolute inset-0 mx-auto flex max-w-6xl items-center px-8">
                    <div className="max-w-lg space-y-4 rounded-lg border border-border/60 bg-background/90 p-6 shadow-lg supports-[backdrop-filter]:bg-background/80 supports-[backdrop-filter]:backdrop-blur-md xl:p-8">
                      <p className="text-xs font-semibold tracking-wider text-brand uppercase">
                        {slide.eyebrow}
                      </p>
                      <h2 className="font-heading text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl xl:text-5xl">
                        <span className="block text-primary">{slide.headline.line1}</span>
                        <span className="block text-brand">{slide.headline.line2}</span>
                      </h2>
                      <p className="text-base text-muted-foreground lg:line-clamp-3">
                        {slide.text}
                      </p>
                      <div className="pt-1">
                        <Button asChild size="lg">
                          <Link href={slide.ctaHref} tabIndex={isActive ? undefined : -1}>
                            {slide.ctaLabel}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mobile content panel */}
                <div className="space-y-3 px-4 py-6 lg:hidden">
                  <p className="text-xs font-semibold tracking-wider text-brand uppercase">
                    {slide.eyebrow}
                  </p>
                  <h2 className="font-heading text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
                    <span className="block text-primary">{slide.headline.line1}</span>
                    <span className="block text-brand">{slide.headline.line2}</span>
                  </h2>
                  <p className="text-base text-muted-foreground">{slide.text}</p>
                  <div className="pt-1">
                    <Button asChild>
                      <Link href={slide.ctaHref} tabIndex={isActive ? undefined : -1}>
                        {slide.ctaLabel}
                      </Link>
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {total > 1 && (
        <div
          data-testid="hero-controls"
          className="flex items-center justify-center gap-2 border-b border-border bg-background py-3"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Previous slide"
            onClick={() => goToSlide(safeIndex - 1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>

          <div className="flex items-center">
            {slides.map((slide, index) => {
              const isActive = index === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => goToSlide(index)}
                  className="inline-flex size-11 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block rounded-full transition-all",
                      isActive ? "h-2.5 w-6 bg-brand" : "size-2.5 bg-primary/40 hover:bg-primary/70",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
            onClick={() => setIsPaused((current) => !current)}
          >
            {isPaused ? (
              <Play className="size-4" aria-hidden="true" />
            ) : (
              <Pause className="size-4" aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Next slide"
            onClick={() => goToSlide(safeIndex + 1)}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </section>
  );
}
