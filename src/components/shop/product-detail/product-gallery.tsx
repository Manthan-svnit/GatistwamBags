"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type { ProductImage } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
  className?: string;
}

export function ProductGallery({ images, productName, className }: ProductGalleryProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [zoomOpen, setZoomOpen] = React.useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  const total = images.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;
  const activeImage = images[safeIndex];

  React.useEffect(() => {
    const track = trackRef.current;
    if (!track || total <= 1) return;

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

  const goToIndex = (index: number) => {
    if (total === 0) return;
    const wrapped = (index + total) % total;
    setActiveIndex(wrapped);

    const track = trackRef.current;
    if (track && typeof track.scrollTo === "function") {
      track.scrollTo({
        left: wrapped * track.clientWidth,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
  };

  const handleZoomKeyDown = (event: React.KeyboardEvent) => {
    if (total <= 1) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToIndex(safeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToIndex(safeIndex + 1);
    }
  };

  if (total === 0 || !activeImage) {
    return null;
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative overflow-hidden rounded-lg bg-muted">
        <div
          ref={trackRef}
          className="flex aspect-[4/5] w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, index) => (
            <div
              key={`${image.src}-${index}`}
              className="relative h-full w-full shrink-0 snap-center"
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                priority={index === 0}
                loading={index === 0 ? undefined : "lazy"}
                unoptimized={image.src.endsWith(".svg")}
                className="object-cover"
              />
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Zoom image"
          onClick={() => setZoomOpen(true)}
          className="absolute top-3 right-3 rounded-full bg-card/90 shadow-sm hover:bg-card"
        >
          <ZoomIn className="size-5 text-primary" aria-hidden="true" />
        </Button>

        {total > 1 && (
          <p
            aria-live="polite"
            className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-card/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm"
          >
            {safeIndex + 1} / {total}
          </p>
        )}
      </div>

      {total > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((image, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={`thumb-${image.src}-${index}`}
                type="button"
                aria-label={`Show image ${index + 1} of ${total}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => goToIndex(index)}
                className={cn(
                  "relative size-16 shrink-0 overflow-hidden rounded-md border bg-muted transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:size-20",
                  isActive ? "border-brand ring-2 ring-brand" : "border-border hover:border-primary",
                )}
              >
                <Image
                  src={image.src}
                  alt=""
                  fill
                  sizes="80px"
                  unoptimized={image.src.endsWith(".svg")}
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent
          className="max-w-3xl p-4 sm:max-w-4xl"
          onKeyDown={handleZoomKeyDown}
        >
          <DialogTitle className="sr-only">Product images</DialogTitle>
          <DialogDescription className="sr-only">
            Enlarged gallery view for {productName}. Use left and right arrow keys to switch images.
          </DialogDescription>

          <div className="relative flex min-h-[50dvh] items-center justify-center rounded-md bg-muted">
            <div className="relative h-[75dvh] max-h-[85dvh] w-full">
              <Image
                src={activeImage.src}
                alt={activeImage.alt}
                fill
                sizes="90vw"
                unoptimized={activeImage.src.endsWith(".svg")}
                className="object-contain"
              />
            </div>

            {total > 1 && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Previous image"
                  onClick={() => goToIndex(safeIndex - 1)}
                  className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-card/90 shadow-sm"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Next image"
                  onClick={() => goToIndex(safeIndex + 1)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-card/90 shadow-sm"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
