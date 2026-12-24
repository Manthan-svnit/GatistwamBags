import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import AccountPage, { metadata } from "./page";

describe("account/page", () => {
  it("exports noindex metadata and renders account coming soon message", () => {
    expect(metadata.title).toBe("Your account");
    expect(metadata.alternates?.canonical).toBe("/account");
    expect(metadata.robots).toEqual({ index: false, follow: false });

    const { container } = render(<AccountPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Your account" })).toBeInTheDocument();
    expectBasicA11y(container);
  });
});
