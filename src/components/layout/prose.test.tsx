import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Prose } from "./prose";

describe("Prose", () => {
  it("renders long-form content inside max-w-3xl wrapper", () => {
    const { container } = render(
      <Prose>
        <h2>Section heading</h2>
        <p>Readable copy</p>
      </Prose>,
    );

    expect(container.firstElementChild?.className).toContain("max-w-3xl");
    expect(screen.getByText("Readable copy")).toBeInTheDocument();
  });
});
