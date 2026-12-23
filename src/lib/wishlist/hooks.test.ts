import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useIsInWishlist, useWishlistCount } from "./hooks";
import { __resetWishlistStoreForTests, add, remove } from "./store";

describe("wishlist hooks", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
  });

  it("updates useIsInWishlist and useWishlistCount when store changes", () => {
    const { result: inWishlist } = renderHook(() => useIsInWishlist("prod-01"));
    const { result: count } = renderHook(() => useWishlistCount());

    expect(inWishlist.current).toBe(false);
    expect(count.current).toBe(0);

    act(() => add("prod-01"));
    expect(inWishlist.current).toBe(true);
    expect(count.current).toBe(1);

    act(() => remove("prod-01"));
    expect(inWishlist.current).toBe(false);
    expect(count.current).toBe(0);
  });
});
