import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { heroSlides } from "@/config/home";
import { HeroSlider } from "./hero-slider";

describe("HeroSlider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Element.prototype.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("renders all slides, 3 dots, and first slide CTA href", () => {
    render(<HeroSlider slides={heroSlides} />);

    expect(screen.getByRole("region", { name: "Featured collections" })).toBeInTheDocument();
    expect(screen.getAllByRole("group", { hidden: true })).toHaveLength(3);

    const dots = [1, 2, 3].map((n) => screen.getByRole("button", { name: `Go to slide ${n}` }));
    expect(dots).toHaveLength(3);
    expect(dots[0]).toHaveAttribute("aria-current", "true");

    const ctaLinks = screen.getAllByRole("link", { name: heroSlides[0].ctaLabel });
    expect(ctaLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of ctaLinks) {
      expect(link).toHaveAttribute("href", heroSlides[0].ctaHref);
    }
  });

  it("applies objectPosition from slide focus and keeps controls outside the image viewport", () => {
    render(<HeroSlider slides={heroSlides} />);

    const viewport = screen.getByTestId("hero-viewport");
    const controls = screen.getByTestId("hero-controls");
    expect(viewport.contains(controls)).toBe(false);

    const firstSlideImages = screen.getAllByAltText(heroSlides[0].imageAlt);
    expect(firstSlideImages.length).toBeGreaterThanOrEqual(1);
    for (const img of firstSlideImages) {
      expect((img as HTMLElement).style.objectPosition).toBe(heroSlides[0].focus ?? "center");
    }
  });

  it("updates aria-current when clicking Next or a dot", () => {
    render(<HeroSlider slides={heroSlides} />);

    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(screen.getByRole("button", { name: "Go to slide 2" })).toHaveAttribute(
      "aria-current",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Go to slide 3" }));
    expect(screen.getByRole("button", { name: "Go to slide 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("autoplays after 6000 ms and stops when Pause is clicked", () => {
    render(<HeroSlider slides={heroSlides} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.getByRole("button", { name: "Go to slide 2" })).toHaveAttribute(
      "aria-current",
      "true",
    );

    const pauseButton = screen.getByRole("button", { name: "Pause slideshow" });
    fireEvent.click(pauseButton);
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(12000);
    });
    expect(screen.getByRole("button", { name: "Go to slide 2" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("does not autoplay when prefers-reduced-motion is enabled", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );

    render(<HeroSlider slides={heroSlides} />);

    act(() => {
      vi.advanceTimersByTime(18000);
    });
    expect(screen.getByRole("button", { name: "Go to slide 1" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });
});
