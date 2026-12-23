import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

describe("Select", () => {
  it("renders trigger with placeholder without crashing", () => {
    render(
      <Select>
        <SelectTrigger aria-label="Bag colour">
          <SelectValue placeholder="Choose a colour" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="navy">Navy</SelectItem>
          <SelectItem value="raspberry">Raspberry</SelectItem>
        </SelectContent>
      </Select>,
    );

    expect(screen.getByRole("combobox", { name: "Bag colour" })).toBeInTheDocument();
    expect(screen.getByText("Choose a colour")).toBeInTheDocument();
  });
});
