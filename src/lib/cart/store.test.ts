import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cartStorageKey, maxQuantityPerLine } from "@/config/shop";
import {
  __resetCartStoreForTests,
  addItem,
  clear,
  getItems,
  removeItem,
  setQuantity,
  subscribe,
} from "./store";

describe("cart store", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetCartStoreForTests();
  });

  it("merges same variant, caps at maxQuantityPerLine, and persists to localStorage", () => {
    addItem({ productId: "p1", variantId: "v1", quantity: 3 });
    addItem({ productId: "p1", variantId: "v1", quantity: 4 });
    expect(getItems()).toEqual([{ productId: "p1", variantId: "v1", quantity: 7 }]);

    addItem({ productId: "p1", variantId: "v1", quantity: 9 });
    expect(getItems()[0].quantity).toBe(maxQuantityPerLine);

    const persisted = JSON.parse(window.localStorage.getItem(cartStorageKey) ?? "[]");
    expect(persisted).toEqual([{ productId: "p1", variantId: "v1", quantity: maxQuantityPerLine }]);
  });

  it("removes line when setQuantity is below 1 and notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    addItem({ productId: "p1", variantId: "v1", quantity: 2 });
    setQuantity("p1", "v1", 0);
    expect(getItems()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    addItem({ productId: "p1", variantId: "v1", quantity: 1 });
    expect(listener).toHaveBeenCalledTimes(2);

    removeItem("p1", "v1");
    clear();
    expect(getItems()).toEqual([]);
  });

  it("ignores corrupted JSON and invalid shapes in localStorage", () => {
    window.localStorage.setItem(cartStorageKey, "{not-valid-json");
    expect(getItems()).toEqual([]);

    __resetCartStoreForTests();
    window.localStorage.setItem(cartStorageKey, JSON.stringify([{ productId: 123 }]));
    expect(getItems()).toEqual([]);
  });

  it("syncs across tabs via the window storage event", () => {
    const listener = vi.fn();
    subscribe(listener);

    window.localStorage.setItem(
      cartStorageKey,
      JSON.stringify([{ productId: "p2", variantId: "v2", quantity: 2 }]),
    );
    window.dispatchEvent(new StorageEvent("storage", { key: cartStorageKey }));

    expect(getItems()).toEqual([{ productId: "p2", variantId: "v2", quantity: 2 }]);
    expect(listener).toHaveBeenCalled();
  });
});
