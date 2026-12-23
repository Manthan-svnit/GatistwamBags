import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ContactPage, { metadata } from "./page";

describe("contact/page", () => {
  it("exports canonical metadata and renders no form", () => {
    expect(metadata.title).toBe("Contact us | Gatistwam");
    expect(metadata.alternates?.canonical).toBe("/contact");

    const { container } = render(<ContactPage />);
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Contact us" })).toBeInTheDocument();
  });
});
