"use client";

import * as React from "react";
import { getIds, getServerSnapshot, subscribe } from "./store";

export function useWishlistIds(): string[] {
  return React.useSyncExternalStore(subscribe, getIds, getServerSnapshot);
}

export function useWishlistCount(): number {
  const ids = useWishlistIds();
  return ids.length;
}

export function useIsInWishlist(id: string): boolean {
  const ids = useWishlistIds();
  return ids.includes(id);
}
