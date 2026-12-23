import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveCartAction } from "./actions";
import { useCartSummary } from "./hooks";
import { __resetCartStoreForTests, addItem, getItems } from "./store";
import { EMPTY_CART_SUMMARY, type CartSummary } from "./types";

vi.mock("./actions", () => ({
  resolveCartAction: vi.fn(),
}));

const mockedAction = vi.mocked(resolveCartAction);

function makeSummary(subtotalPaise: number, removed: CartSummary["removed"] = []): CartSummary {
  return {
    ...EMPTY_CART_SUMMARY,
    subtotalPaise,
    itemCount: subtotalPaise > 0 ? 1 : 0,
    removed,
  };
}

describe("useCartSummary", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
    mockedAction.mockReset();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
  });

  it("makes no server call for an empty cart", () => {
    const { result } = renderHook(() => useCartSummary());
    expect(result.current.summary.subtotalPaise).toBe(0);
    expect(mockedAction).not.toHaveBeenCalled();
  });

  it("ignores stale slower responses", async () => {
    let resolveFirst!: (value: Awaited<ReturnType<typeof resolveCartAction>>) => void;
    let resolveSecond!: (value: Awaited<ReturnType<typeof resolveCartAction>>) => void;

    mockedAction
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecond = resolve;
          }),
      );

    addItem({ productId: "prod-01", variantId: "v1", quantity: 1 });
    const { result } = renderHook(() => useCartSummary());

    act(() => {
      addItem({ productId: "prod-02", variantId: "v2", quantity: 1 });
    });

    await act(async () => {
      resolveSecond({ ok: true, summary: makeSummary(200000) });
    });

    await waitFor(() => {
      expect(result.current.summary.subtotalPaise).toBe(200000);
    });

    await act(async () => {
      resolveFirst({ ok: true, summary: makeSummary(100000) });
    });

    expect(result.current.summary.subtotalPaise).toBe(200000);
  });

  it("drops removed items from the store", async () => {
    addItem({ productId: "gone", variantId: "v1", quantity: 1 });
    mockedAction.mockResolvedValueOnce({
      ok: true,
      summary: makeSummary(0, [{ productId: "gone", variantId: "v1" }]),
    });

    renderHook(() => useCartSummary());

    await waitFor(() => {
      expect(getItems()).toEqual([]);
    });
  });
});
