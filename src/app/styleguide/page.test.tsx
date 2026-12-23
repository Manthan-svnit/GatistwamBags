import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StyleguidePage from "./page";

describe("StyleguidePage", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws Next.js not-found error when NODE_ENV is production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await expect(StyleguidePage()).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK|NEXT_NOT_FOUND/);
  });

  it("renders without throwing when NODE_ENV is development", async () => {
    vi.stubEnv("NODE_ENV", "development");

    render(await StyleguidePage());
    expect(
      screen.getByRole("heading", { level: 1, name: "Gatistwam Styleguide" }),
    ).toBeInTheDocument();
  });
});
