import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AccountPage, { metadata } from "./page";

describe("account/page", () => {
  it("exports noindex metadata and renders account coming soon message", () => {
    expect(metadata.title).toBe("Your account | Gatistwam");
    expect(metadata.alternates?.canonical).toBe("/account");
    expect(metadata.robots).toEqual({ index: false, follow: false });

    render(<AccountPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Your account" })).toBeInTheDocument();
  });
});
