import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ContactCards } from "./contact-cards";

describe("ContactCards", () => {
  it("renders WhatsApp, mailto, and tel links when real values are provided", () => {
    render(
      <ContactCards
        whatsappNumber="919876543210"
        email="hello@gatistwam.in"
        phone="+91 98765 43210"
        address="Surat, Gujarat"
        hours="Mon–Sat, 10am–6pm"
      />,
    );

    expect(screen.getByRole("link", { name: "Chat on WhatsApp" })).toHaveAttribute(
      "href",
      `https://wa.me/919876543210?text=${encodeURIComponent("Hi Gatistwam! I have a question.")}`,
    );
    expect(screen.getByRole("link", { name: "hello@gatistwam.in" })).toHaveAttribute(
      "href",
      "mailto:hello@gatistwam.in",
    );
    expect(screen.getByRole("link", { name: "+91 98765 43210" })).toHaveAttribute(
      "href",
      "tel:+919876543210",
    );
  });

  it("renders no WhatsApp card and no mailto/tel links for placeholder values", () => {
    render(
      <ContactCards
        whatsappNumber={undefined}
        email="TODO(client): email"
        phone="TODO(client): phone number"
        address="TODO(client): address"
        hours="TODO(client): hours"
      />,
    );

    expect(screen.queryByRole("link", { name: "Chat on WhatsApp" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("TODO(client): email")).toBeInTheDocument();
  });
});
