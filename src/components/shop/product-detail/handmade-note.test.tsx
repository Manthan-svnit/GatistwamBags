import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { handmadeNote } from "@/config/product-page";
import { HandmadeNote } from "./handmade-note";

describe("HandmadeNote", () => {
  it("renders configured handmade note title and text", () => {
    render(<HandmadeNote />);

    expect(screen.getByText(handmadeNote.title)).toBeInTheDocument();
    expect(screen.getByText(handmadeNote.text)).toBeInTheDocument();
  });
});
