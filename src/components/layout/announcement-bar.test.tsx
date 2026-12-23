import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnnouncementBar } from "./announcement-bar";

describe("AnnouncementBar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rotates messages after 5 seconds", () => {
    render(<AnnouncementBar messages={["First", "Second", "Third"]} />);
    expect(screen.getByText("First")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Second")).toBeInTheDocument();
  });

  it("changes messages using previous and next buttons", () => {
    render(<AnnouncementBar messages={["First", "Second", "Third"]} />);

    fireEvent.click(screen.getByRole("button", { name: "Next announcement" }));
    expect(screen.getByText("Second")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous announcement" }));
    expect(screen.getByText("First")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous announcement" }));
    expect(screen.getByText("Third")).toBeInTheDocument();
  });

  it("pauses rotation on hover", () => {
    render(<AnnouncementBar messages={["First", "Second"]} />);
    const region = screen.getByRole("region", { name: "Announcements" });

    fireEvent.mouseEnter(region);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("First")).toBeInTheDocument();

    fireEvent.mouseLeave(region);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Second")).toBeInTheDocument();
  });
});
