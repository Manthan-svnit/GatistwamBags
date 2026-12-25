import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CsvImportClient } from "@/components/admin/csv-import-client";
import { expectBasicA11y } from "@/test/a11y";
import { metadata } from "./page";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/admin/csv-import-actions", () => ({
  previewCsvImportAction: vi.fn(),
  confirmCsvImportAction: vi.fn(),
}));

describe("admin/products/import page", () => {
  it("sets noindex metadata", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("renders template download, file upload, update toggle, and passes basic a11y", () => {
    const { container } = render(<CsvImportClient />);
    expect(screen.getByRole("button", { name: "Download template" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose CSV file" })).toBeInTheDocument();
    expect(screen.getByLabelText(/update existing products/i)).toBeInTheDocument();
    expectBasicA11y(container);
  });
});
