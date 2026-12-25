import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import ContactPage, { metadata } from "./page";

describe("contact/page", () => {
  it("exports canonical metadata and renders no form", async () => {
    expect(metadata.title).toBe("Contact us");
    expect(metadata.alternates?.canonical).toBe("/contact");

    const { container } = render(await ContactPage());
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Contact us" })).toBeInTheDocument();
    expectBasicA11y(container);
  });
});
