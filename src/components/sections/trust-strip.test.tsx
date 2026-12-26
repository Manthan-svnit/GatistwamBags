import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { trustItems } from "@/config/home";
import { TrustStrip } from "./trust-strip";

describe("TrustStrip", () => {
  it("renders all configured trust items", () => {
    render(<TrustStrip items={trustItems} />);

    for (const item of trustItems) {
      expect(screen.getByText(item.title)).toBeInTheDocument();
      expect(screen.getByText(item.text)).toBeInTheDocument();
    }
    expect(screen.queryByText(/netbanking|cards/i)).not.toBeInTheDocument();
  });
});
