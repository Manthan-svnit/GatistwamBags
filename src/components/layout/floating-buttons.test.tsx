import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { FloatingButtons } from "./floating-buttons";

describe("FloatingButtons", () => {
  it("omits WhatsApp link when no number is provided", () => {
    render(<FloatingButtons whatsappNumber={undefined} />);
    expect(screen.queryByRole("link", { name: "Chat on WhatsApp" })).not.toBeInTheDocument();
  });

  it("renders WhatsApp link with encoded message when a number is provided", () => {
    render(<FloatingButtons whatsappNumber="919876543210" />);
    const link = screen.getByRole("link", { name: "Chat on WhatsApp" });
    expect(link).toHaveAttribute(
      "href",
      `https://wa.me/919876543210?text=${encodeURIComponent(siteConfig.whatsappMessage)}`,
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("includes --floating-offset in the container bottom positioning class", () => {
    document.documentElement.style.setProperty("--floating-offset", "88px");
    const { container } = render(<FloatingButtons whatsappNumber="919876543210" />);
    const wrapper = container.firstElementChild;
    expect(wrapper?.className).toContain("--floating-offset");
    document.documentElement.style.removeProperty("--floating-offset");
  });

  it("renders back-to-top button with 44px minimum tap target (size-11)", () => {
    Object.defineProperty(window, "scrollY", { value: 500, configurable: true });
    render(<FloatingButtons whatsappNumber="919876543210" />);
    fireEvent.scroll(window);

    const btn = screen.getByRole("button", { name: "Back to top" });
    expect(btn.className).toContain("size-11");
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });
});
