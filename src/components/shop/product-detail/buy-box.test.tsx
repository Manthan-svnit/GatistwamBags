import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { __resetCartStoreForTests, getItems } from "@/lib/cart/store";
import { cartUiStore } from "@/lib/cart/ui-store";
import { products } from "@/lib/catalog/data/products";
import type { Product } from "@/lib/catalog";
import { BuyBox } from "./buy-box";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const SITE_URL = "https://gatistwam.example";

function makeLowStockProduct(): Product {
  return {
    id: "low-stock-prod",
    slug: "low-stock-bag",
    name: "Low Stock Bag",
    shortDescription: "Limited batch bag.",
    description: "Limited batch cotton bag.",
    categorySlug: "tote-bags",
    images: [{ src: "/placeholders/bag-1.svg", alt: "Low stock bag" }],
    variants: [
      {
        id: "v-low",
        sku: "LOW-001",
        label: "Natural",
        options: { color: "Natural" },
        pricePaise: 59900,
        stock: 3,
      },
    ],
    badges: [],
    material: "Cotton",
    dimensions: "30 x 30 cm",
    care: "Spot clean",
    rating: { average: 0, count: 0 },
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    createdAt: "2026-11-01",
  };
}

describe("BuyBox", () => {
  afterEach(() => {
    document.documentElement.style.removeProperty("--floating-offset");
    window.localStorage.clear();
    __resetCartStoreForTests();
    cartUiStore.close();
    pushMock.mockClear();
    vi.unstubAllGlobals();
  });

  it("adds to cart store and opens drawer on Add to cart; navigates on Buy now", () => {
    const product = products.find((p) => p.id === "prod-01")!;
    render(<BuyBox product={product} siteUrl={SITE_URL} />);

    fireEvent.click(screen.getByRole("button", { name: "Add to cart" }));
    expect(getItems()).toEqual([
      { productId: product.id, variantId: product.variants[0].id, quantity: 1 },
    ]);
    expect(cartUiStore.getSnapshot()).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Buy now" }));
    expect(getItems()[0].quantity).toBe(2);
    expect(pushMock).toHaveBeenCalledWith("/cart");
  });

  it("updates price and SKU when selecting another variant", () => {
    const ranged = products.find((p) => p.id === "prod-01")!;
    render(<BuyBox product={ranged} siteUrl={SITE_URL} />);

    expect(screen.getByText("₹699")).toBeInTheDocument();
    expect(screen.getByText("SKU: GTW-TOTE-001-NAT-M")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Large" }));
    expect(screen.getByText("₹899")).toBeInTheDocument();
    expect(screen.getByText("SKU: GTW-TOTE-001-NAT-L")).toBeInTheDocument();
  });

  it("shows disabled Sold out and hides Add to cart for sold-out product", () => {
    const soldOut = products.find((p) => p.id === "prod-09")!;
    render(<BuyBox product={soldOut} siteUrl={SITE_URL} />);

    expect(screen.queryByRole("button", { name: "Add to cart" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });

  it("shows Only n left for low stock and caps stepper quantity at stock", () => {
    const lowStock = makeLowStockProduct();
    render(<BuyBox product={lowStock} siteUrl={SITE_URL} />);

    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
    const inc = screen.getByRole("button", { name: "Increase quantity" });
    fireEvent.click(inc);
    fireEvent.click(inc);
    expect(inc).toBeDisabled();
  });

  it("validates pincode delivery estimates", () => {
    const product = products.find((p) => p.id === "prod-01")!;
    render(<BuyBox product={product} siteUrl={SITE_URL} />);

    const input = screen.getByLabelText("Delivery pincode");
    const check = screen.getByRole("button", { name: "Check" });

    fireEvent.change(input, { target: { value: "123" } });
    fireEvent.click(check);
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid 6-digit pincode.");

    fireEvent.change(input, { target: { value: "395007" } });
    fireEvent.click(check);
    expect(
      screen.getByText("Estimated delivery in 2 to 4 working days to 395007."),
    ).toBeInTheDocument();
  });

  it("renders WhatsApp inquiry link only when whatsappNumber is provided", () => {
    const product = products.find((p) => p.id === "prod-01")!;
    const { rerender } = render(<BuyBox product={product} siteUrl={SITE_URL} />);
    expect(
      screen.queryByRole("link", { name: "Ask about this product on WhatsApp" }),
    ).not.toBeInTheDocument();

    rerender(<BuyBox product={product} siteUrl={SITE_URL} whatsappNumber="919876543210" />);
    const link = screen.getByRole("link", { name: "Ask about this product on WhatsApp" });
    expect(link.getAttribute("href")).toContain("https://wa.me/919876543210?text=");
    expect(link.getAttribute("href")).toContain(encodeURIComponent(product.name));
  });

  it("toggles sticky bar and --floating-offset using IntersectionObserver", () => {
    let observerCallback: IntersectionObserverCallback | undefined;
    const observedTargets: Element[] = [];

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds = [];
      constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb;
      }
      observe(target: Element) {
        observedTargets.push(target);
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    const endMarker = document.createElement("div");
    endMarker.id = "pdp-end";
    document.body.appendChild(endMarker);

    const product = products.find((p) => p.id === "prod-01")!;
    const { unmount } = render(<BuyBox product={product} siteUrl={SITE_URL} />);

    expect(screen.queryByTestId("sticky-buy-bar")).not.toBeInTheDocument();
    const ctaTarget = observedTargets[0];

    act(() => {
      observerCallback?.(
        [
          { target: ctaTarget, isIntersecting: false } as unknown as IntersectionObserverEntry,
          { target: endMarker, isIntersecting: false } as unknown as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      );
    });

    expect(screen.getByTestId("sticky-buy-bar")).toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue("--floating-offset")).toBe("88px");

    act(() => {
      observerCallback?.(
        [{ target: endMarker, isIntersecting: true } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });

    expect(screen.queryByTestId("sticky-buy-bar")).not.toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue("--floating-offset")).toBe("");

    unmount();
    endMarker.remove();
  });
});
