import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { maxWishlistItems, wishlistStorageKey } from "@/config/shop";
import {
  __resetWishlistStoreForTests,
  add,
  clear,
  getIds,
  has,
  remove,
  subscribe,
  toggle,
} from "./store";

describe("wishlist store", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
  });

  it("adds newest first without duplicates, removes, toggles, and persists", () => {
    add("prod-01");
    add("prod-02");
    add("prod-01");
    expect(getIds()).toEqual(["prod-02", "prod-01"]);
    expect(has("prod-02")).toBe(true);

    expect(toggle("prod-02")).toBe(false);
    expect(getIds()).toEqual(["prod-01"]);

    expect(toggle("prod-03")).toBe(true);
    expect(getIds()).toEqual(["prod-03", "prod-01"]);

    remove("prod-01");
    expect(getIds()).toEqual(["prod-03"]);
    expect(JSON.parse(window.localStorage.getItem(wishlistStorageKey) ?? "[]")).toEqual([
      "prod-03",
    ]);

    clear();
    expect(getIds()).toEqual([]);
  });

  it("caps at maxWishlistItems dropping the oldest", () => {
    for (let i = 1; i <= maxWishlistItems + 5; i += 1) {
      add(`prod-${i}`);
    }
    const ids = getIds();
    expect(ids).toHaveLength(maxWishlistItems);
    expect(ids[0]).toBe(`prod-${maxWishlistItems + 5}`);
    expect(ids.includes("prod-1")).toBe(false);
  });

  it("ignores corrupted JSON and invalid shapes", () => {
    window.localStorage.setItem(wishlistStorageKey, "{broken");
    expect(getIds()).toEqual([]);

    __resetWishlistStoreForTests();
    window.localStorage.setItem(wishlistStorageKey, JSON.stringify([123, ""]));
    expect(getIds()).toEqual([]);
  });

  it("syncs via storage event and supports subscribe/unsubscribe", () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);

    window.localStorage.setItem(wishlistStorageKey, JSON.stringify(["prod-05"]));
    window.dispatchEvent(new StorageEvent("storage", { key: wishlistStorageKey }));
    expect(getIds()).toEqual(["prod-05"]);
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    add("prod-06");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
