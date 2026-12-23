import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";

describe("error page", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders message, logs only digest, and calls reset on Try again", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const resetMock = vi.fn();
    const err = Object.assign(new Error("sensitive internal detail"), { digest: "DIGEST-123" });

    render(<ErrorPage error={err} reset={resetMock} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    expect(consoleSpy).toHaveBeenCalledWith("DIGEST-123");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(resetMock).toHaveBeenCalledTimes(1);
  });
});
