import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListingHelpCard } from "./listing-help-card";

describe("ListingHelpCard", () => {
  it("renders WhatsApp link with encoded message when number is set", () => {
    render(<ListingHelpCard whatsappNumber="919876543210" />);
    const link = screen.getByRole("link", { name: "Chat on WhatsApp" });
    expect(link).toHaveAttribute(
      "href",
      `https://wa.me/919876543210?text=${encodeURIComponent("Hi Gatistwam! I need help choosing a bag.")}`,
    );
  });

  it("falls back to Contact us link when no number is configured", () => {
    render(<ListingHelpCard whatsappNumber={undefined} />);
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });
});
