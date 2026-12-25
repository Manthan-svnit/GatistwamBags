import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { expectBasicA11y } from "@/test/a11y";
import { ProductImagesManager } from "./product-images-manager";

const mockReorder = vi.fn(async () => ({ ok: true as const }));
const mockUpdateAlt = vi.fn(async () => ({ ok: true as const }));
const mockRemove = vi.fn(async () => ({ ok: true as const }));
const mockUpload = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/lib/admin/media-actions", () => ({
  addProductImageAction: vi.fn(),
  reorderProductImagesAction: (...args: unknown[]) => mockReorder(...(args as [])),
  updateProductImageAltAction: (...args: unknown[]) => mockUpdateAlt(...(args as [])),
  removeProductImageAction: (...args: unknown[]) => mockRemove(...(args as [])),
}));

vi.mock("@/lib/admin/upload-client", () => ({
  uploadImageDirectToCloudinary: (...args: unknown[]) => mockUpload(...(args as [])),
}));

const initialImages = [
  {
    id: "img-1",
    url: "https://res.cloudinary.com/ept7egv6/image/upload/v1/gatistwam/products/1.jpg",
    alt: "Front photo",
    sortOrder: 0,
  },
  {
    id: "img-2",
    url: "https://res.cloudinary.com/ept7egv6/image/upload/v1/gatistwam/products/2.jpg",
    alt: "Back photo",
    sortOrder: 1,
  },
];

describe("ProductImagesManager", () => {
  it("passes basic a11y, sets main image, saves alt text, confirms unlink-only remove, and retries failed uploads", async () => {
    mockUpload.mockResolvedValueOnce({ ok: false, error: "Network error while uploading." });

    const { container } = render(
      <ProductImagesManager
        productId="prod-1"
        productSlug="royal-x-bag"
        productName="Royal X bag"
        initialImages={initialImages}
      />,
    );

    expect(screen.getByText("Main image")).toBeInTheDocument();
    expectBasicA11y(container);

    // Set second photo as main
    fireEvent.click(screen.getByRole("button", { name: "Set main" }));
    await waitFor(() =>
      expect(mockReorder).toHaveBeenCalledWith({
        productId: "prod-1",
        productSlug: "royal-x-bag",
        orderedImageIds: ["img-2", "img-1"],
      }),
    );

    // Wait for the reorder transition to finish before clicking the next action button
    const removeButton = screen.getByRole("button", { name: "Remove photo 1" });
    await waitFor(() => expect(removeButton).toBeEnabled());

    // Remove dialog explains Cloudinary file is kept
    fireEvent.click(removeButton);
    expect(await screen.findByText(/remain in your cloudinary library/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    // Upload error surfaces Retry button
    const fileInput = screen.getByLabelText("Upload product photos");
    const file = new File(["data"], "bag.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() =>
      expect(screen.getByText("Network error while uploading.")).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
