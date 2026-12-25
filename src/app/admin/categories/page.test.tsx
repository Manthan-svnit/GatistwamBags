import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CategoriesManager } from "@/components/admin/categories-manager";
import type { AdminCategory } from "@/lib/admin/categories";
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

vi.mock("@/lib/admin/category-actions", () => ({
  createCategoryAction: vi.fn(async () => ({ ok: true, message: "Added" })),
  updateCategoryAction: vi.fn(async () => ({ ok: true, message: "Saved" })),
  toggleCategoryVisibilityAction: vi.fn(async () => ({ ok: true, message: "Updated" })),
  reorderCategoryAction: vi.fn(async () => ({ ok: true, message: "Reordered" })),
  deleteCategoryAction: vi.fn(async () => ({ ok: true, message: "Deleted" })),
}));

const sampleCategories: AdminCategory[] = [
  {
    id: "cat-1",
    slug: "velvet-bags",
    name: "Velvet Bags",
    description: "Soft velvet bags",
    imageUrl: null,
    imagePublicId: null,
    sortOrder: 0,
    isActive: true,
    productCount: 3,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "cat-2",
    slug: "pouches",
    name: "Pouches",
    description: "",
    imageUrl: null,
    imagePublicId: null,
    sortOrder: 1,
    isActive: false,
    productCount: 0,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
  },
];

describe("admin/categories page", () => {
  it("sets noindex metadata", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("renders list, passes basic a11y, warns on slug change, and blocks delete when products exist", () => {
    const { container } = render(<CategoriesManager categories={sampleCategories} />);

    expect(screen.getByText("Velvet Bags")).toBeInTheDocument();
    expect(screen.getByText("Pouches")).toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
    expectBasicA11y(container);

    // Edit dialog warns before changing an existing slug
    fireEvent.click(screen.getByRole("button", { name: "Edit Velvet Bags" }));
    const slugInput = screen.getByLabelText("Slug");
    fireEvent.change(slugInput, { target: { value: "luxury-velvet-bags" } });
    expect(screen.getByText(/changing this slug will break existing links/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    // Delete dialog disables confirm button when products exist
    fireEvent.click(screen.getByRole("button", { name: "Delete Velvet Bags" }));
    expect(screen.getByRole("button", { name: "Delete category" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    // Delete dialog enables confirm button when category is empty
    fireEvent.click(screen.getByRole("button", { name: "Delete Pouches" }));
    expect(screen.getByRole("button", { name: "Delete category" })).not.toBeDisabled();
  });
});
