"use client";

import * as React from "react";
import { ArrowUp, MessageCircle } from "lucide-react";
import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";

export interface FloatingButtonsProps {
  whatsappNumber?: string;
  whatsappMessage?: string;
}

const SCROLL_THRESHOLD_PX = 400;

export function FloatingButtons({
  whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  whatsappMessage = siteConfig.whatsappMessage,
}: FloatingButtonsProps) {
  const [showBackToTop, setShowBackToTop] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > SCROLL_THRESHOLD_PX);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleBackToTop = () => {
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`
    : null;

  if (!showBackToTop && !whatsappHref) {
    return null;
  }

  return (
    <div className="fixed right-4 bottom-[calc(16px+env(safe-area-inset-bottom)+var(--floating-offset,0px))] z-30 flex flex-col items-center gap-3">
      {showBackToTop && (
        <button
          type="button"
          onClick={handleBackToTop}
          aria-label="Back to top"
          className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
        >
          <ArrowUp className="size-4" aria-hidden="true" />
        </button>
      )}

      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="inline-flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-lg transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
        >
          <MessageCircle className="size-6" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
