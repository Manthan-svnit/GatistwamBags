import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";

describe("Badge", () => {
  it("renders text for new, sale, and soldOut variants", () => {
    render(
      <div>
        <Badge variant="new">New</Badge>
        <Badge variant="sale">Sale</Badge>
        <Badge variant="soldOut">Sold out</Badge>
      </div>,
    );

    expect(screen.getByText("New")).toHaveAttribute("data-variant", "new");
    expect(screen.getByText("Sale")).toHaveAttribute("data-variant", "sale");
    expect(screen.getByText("Sold out")).toHaveAttribute("data-variant", "soldOut");
  });
});
