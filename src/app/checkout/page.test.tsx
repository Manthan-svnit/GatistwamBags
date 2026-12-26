import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CheckoutClient } from "@/components/checkout/checkout-client";
import { resolveCartAction } from "@/lib/cart/actions";
import { __resetCartStoreForTests, addItem, getItems } from "@/lib/cart/store";
import { placePendingOrderAction } from "@/lib/checkout/actions";
import { EMPTY_CART_SUMMARY, type CartSummary } from "@/lib/cart/types";
import { expectBasicA11y } from "@/test/a11y";
import CheckoutPage, { metadata } from "./page";

const pushMock = vi.fn();
const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
const getCurrentAccountSessionMock = vi.fn();
const getCurrentUserProfileMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("@/lib/auth/require-admin", () => ({
  getCurrentAccountSession: () => getCurrentAccountSessionMock(),
  getCurrentUserProfile: (...args: unknown[]) => getCurrentUserProfileMock(...args),
}));

vi.mock("@/lib/server-env", () => ({
  readCatalogSource: () => "supabase",
}));

vi.mock("@/lib/content/storefront-content", () => ({
  getSiteSettings: async () => ({ shippingFeePaise: 9900 }),
}));

vi.mock("@/lib/cart/actions", () => ({
  resolveCartAction: vi.fn(),
}));

vi.mock("@/lib/checkout/actions", () => ({
  placePendingOrderAction: vi.fn(),
}));

const mockedCartAction = vi.mocked(resolveCartAction);
const mockedPlaceOrder = vi.mocked(placePendingOrderAction);

const subThresholdSummary: CartSummary = {
  ...EMPTY_CART_SUMMARY,
  itemCount: 1,
  subtotalPaise: 50000,
  amountToFreeShippingPaise: 49900,
  canCheckout: true,
  lines: [
    {
      productId: "11111111-1111-4111-8111-111111111111",
      variantId: "22222222-2222-4222-8222-222222222222",
      slug: "royal-x-bag",
      name: "Royal X bag",
      variantLabel: "Green",
      image: { src: "/placeholders/bag-1.svg", alt: "Royal X bag" },
      unitPricePaise: 50000,
      quantity: 1,
      maxQuantity: 10,
      status: "ok",
      quantityAdjusted: false,
    },
  ],
};

describe("checkout page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
    mockedCartAction.mockReset();
    mockedPlaceOrder.mockReset();
    pushMock.mockReset();
    redirectMock.mockClear();
    getCurrentAccountSessionMock.mockReset();
    getCurrentUserProfileMock.mockReset();
    addItem({
      productId: "11111111-1111-4111-8111-111111111111",
      variantId: "22222222-2222-4222-8222-222222222222",
      quantity: 1,
    });
    mockedCartAction.mockResolvedValue({ ok: true, summary: subThresholdSummary });
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
  });

  it("exports noindex metadata", () => {
    expect(metadata.title).toBe("Checkout");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("labels payment coming soon, prefills profile, and blocks checkout when shipping fee is unset", async () => {
    const { container } = render(
      <CheckoutClient
        prefill={{
          name: "Aditi Rao",
          email: "aditi@example.com",
          phone: "9876543210",
          addressLine1: "12 MG Road",
          addressLine2: "",
          city: "Ahmedabad",
          state: "Gujarat",
          pinCode: "380001",
        }}
        shippingFeePaise={null}
        checkoutEnabled={true}
        isSupabaseMode={true}
      />,
    );

    expect(await screen.findByText("How ordering works")).toBeInTheDocument();
    expect(screen.getByText(/contact you to confirm the order and arrange payment/i)).toBeInTheDocument();
    expect(screen.queryByText(/payment coming soon/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveValue("Aditi Rao");
    expect(screen.getByText(/Shipping fee has not been configured/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Place order" })).toBeDisabled();
    expectBasicA11y(container);
  });

  it("keeps button disabled when checkout is disabled on live site", async () => {
    render(
      <CheckoutClient
        prefill={{
          name: "",
          email: "",
          phone: "",
          addressLine1: "",
          addressLine2: "",
          city: "",
          state: "",
          pinCode: "",
        }}
        shippingFeePaise={9900}
        checkoutEnabled={false}
        isSupabaseMode={true}
      />,
    );

    expect(await screen.findByText(/currently disabled on the live site/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Checkout unavailable" })).toBeDisabled();
    expect(screen.queryByText(/Checking out as a guest/i)).not.toBeInTheDocument();
  });

  it("redirects guests on the server from /checkout to /account?next=/checkout", async () => {
    getCurrentAccountSessionMock.mockResolvedValueOnce({ user: null, admin: null });
    await expect(CheckoutPage()).rejects.toThrow("NEXT_REDIRECT:/account?next=/checkout");
  });

  it("sends expired sessions back to sign in while keeping the cart intact", async () => {
    mockedPlaceOrder.mockResolvedValueOnce({
      ok: false,
      code: "UNAUTHENTICATED",
      error: "You have to sign in first to place an order.",
    });

    render(
      <CheckoutClient
        prefill={{
          name: "Aditi Rao",
          email: "aditi@example.com",
          phone: "9876543210",
          addressLine1: "12 MG Road",
          addressLine2: "",
          city: "Ahmedabad",
          state: "Gujarat",
          pinCode: "380001",
        }}
        shippingFeePaise={9900}
        checkoutEnabled={true}
        isSupabaseMode={true}
      />,
    );

    const submitBtn = await screen.findByRole("button", { name: "Place order" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/account?next=/checkout");
    });
    expect(getItems()).toHaveLength(1);
  });
});
