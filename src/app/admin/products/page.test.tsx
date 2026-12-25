import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ProductForm } from "@/components/admin/product-form";
import { ProductsList } from "@/components/admin/products-list";
import type { AdminCategoryOption, AdminProductDetail, AdminProductSummary } from "@/lib/admin/products";
import { expectBasicA11y } from "@/test/a11y";
import { metadata as editMetadata } from "./[id]/page";
import { metadata as newMetadata } from "./new/page";
import { metadata as listMetadata } from "./page";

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

vi.mock("@/lib/admin/product-actions", () => ({
  saveProductAction: vi.fn(async () => ({ ok: true, productId: "p-1", message: "Saved" })),
  archiveProductAction: vi.fn(async () => ({ ok: true, message: "Archived" })),
  restoreProductDraftAction: vi.fn(async () => ({ ok: true, message: "Restored" })),
}));

const categories: AdminCategoryOption[] = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Velvet Bags", slug: "velvet-bags", isActive: true },
];

const summaries: AdminProductSummary[] = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    slug: "royal-x-bag",
    name: "Royal X bag",
    categoryId: categories[0].id,
    categoryName: "Velvet Bags",
    status: "published",
    imageUrl: null,
    imageCount: 0,
    variantCount: 1,
    activeVariantCount: 1,
    minPricePaise: 20000,
    maxPricePaise: 20000,
    totalStock: 10,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    updatedAt: "2026-12-24T00:00:00Z",
  },
];

const detail: AdminProductDetail = {
  id: "22222222-2222-4222-8222-222222222222",
  slug: "royal-x-bag",
  name: "Royal X bag",
  categoryId: categories[0].id,
  shortDescription: "Soft velvet bag",
  description: "Full description",
  material: "Velvet",
  dimensions: "18×16 inch",
  care: "",
  badges: ["handmade"],
  isNew: true,
  isFeatured: true,
  isBestSeller: false,
  status: "published",
  images: [],
  variants: [
    {
      id: "33333333-3333-4333-8333-333333333333",
      productId: "22222222-2222-4222-8222-222222222222",
      sku: "GTW-RX-1",
      label: "Green / Large",
      color: "Green",
      size: "Large",
      pricePaise: 20000,
      mrpPaise: 23000,
      stock: 5,
      sortOrder: 0,
      isActive: true,
    },
  ],
  createdAt: "2026-12-24T00:00:00Z",
  updatedAt: "2026-12-24T00:00:00Z",
};

describe("admin/products pages", () => {
  it("sets noindex metadata on list, new, and edit routes", () => {
    expect(listMetadata.robots).toEqual({ index: false, follow: false });
    expect(newMetadata.robots).toEqual({ index: false, follow: false });
    expect(editMetadata.robots).toEqual({ index: false, follow: false });
  });

  it("renders ProductsList with filters, archive dialog, and passes basic a11y", () => {
    const { container } = render(
      <ProductsList
        products={summaries}
        categories={categories}
        initialQuery=""
        initialStatus="all"
        initialCategoryId="all"
      />,
    );

    expect(screen.getByText("Royal X bag")).toBeInTheDocument();
    expect(screen.getByLabelText("Search")).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toBeInTheDocument();
    expect(screen.getByLabelText("Category")).toBeInTheDocument();
    expectBasicA11y(container);

    fireEvent.click(screen.getByRole("button", { name: "Archive Royal X bag" }));
    expect(screen.getByRole("heading", { name: "Archive product?" })).toBeInTheDocument();
  });

  it("warns on published slug change, supports adding/deactivating variants, and shows publish blockers", () => {
    const { container } = render(<ProductForm product={detail} categories={categories} />);
    expectBasicA11y(container);

    fireEvent.change(screen.getByLabelText("Slug"), { target: { value: "royal-x-bag-v2" } });
    expect(screen.getByText(/this product is published\. changing the slug/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
    expect(screen.getByText("Variant 2")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Deactivate" })[0]);
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    // Deactivating the only priced variant should show the publish blocker notice
    expect(screen.getByText(/cannot publish yet — missing/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save product" })).toBeDisabled();
  });
});
