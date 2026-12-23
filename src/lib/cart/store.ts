import { cartStorageKey, maxQuantityPerLine } from "@/config/shop";
import { CartItemsSchema, type CartItem } from "./types";

const EMPTY_ITEMS: CartItem[] = [];

type Listener = () => void;

let currentItems: CartItem[] = EMPTY_ITEMS;
let initialized = false;
let storageListenerAttached = false;
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readFromStorage(): CartItem[] {
  if (typeof window === "undefined") {
    return EMPTY_ITEMS;
  }

  try {
    const raw = window.localStorage.getItem(cartStorageKey);
    if (!raw) return EMPTY_ITEMS;
    const json: unknown = JSON.parse(raw);
    const parsed = CartItemsSchema.safeParse(json);
    return parsed.success ? parsed.data : EMPTY_ITEMS;
  } catch {
    return EMPTY_ITEMS;
  }
}

function writeToStorage(items: CartItem[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (items.length === 0) {
      window.localStorage.removeItem(cartStorageKey);
    } else {
      window.localStorage.setItem(cartStorageKey, JSON.stringify(items));
    }
  } catch {
    // Storage may be blocked or full; keep in-memory state.
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== cartStorageKey && event.key !== null) {
    return;
  }
  currentItems = readFromStorage();
  emit();
}

function ensureInitialized(): void {
  if (typeof window === "undefined") {
    return;
  }

  if (!initialized) {
    currentItems = readFromStorage();
    initialized = true;
  }

  if (!storageListenerAttached) {
    window.addEventListener("storage", handleStorageEvent);
    storageListenerAttached = true;
  }
}

function commit(nextItems: CartItem[]): void {
  currentItems = nextItems.length === 0 ? EMPTY_ITEMS : nextItems;
  initialized = true;
  writeToStorage(currentItems);
  emit();
}

export function getItems(): CartItem[] {
  ensureInitialized();
  return currentItems;
}

export function getServerSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

export function subscribe(listener: Listener): () => void {
  ensureInitialized();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function addItem(item: CartItem): void {
  ensureInitialized();
  const clampedAdd = Math.max(1, Math.min(Math.floor(item.quantity), maxQuantityPerLine));
  const index = currentItems.findIndex(
    (existing) => existing.productId === item.productId && existing.variantId === item.variantId,
  );

  if (index === -1) {
    commit([
      ...currentItems,
      { productId: item.productId, variantId: item.variantId, quantity: clampedAdd },
    ]);
    return;
  }

  const next = currentItems.map((existing, i) =>
    i === index
      ? { ...existing, quantity: Math.min(existing.quantity + clampedAdd, maxQuantityPerLine) }
      : existing,
  );
  commit(next);
}

export function setQuantity(productId: string, variantId: string, quantity: number): void {
  ensureInitialized();
  const floored = Math.floor(quantity);
  if (floored < 1) {
    removeItem(productId, variantId);
    return;
  }

  const clamped = Math.min(floored, maxQuantityPerLine);
  let changed = false;
  const next = currentItems.map((existing) => {
    if (existing.productId === productId && existing.variantId === variantId) {
      if (existing.quantity !== clamped) {
        changed = true;
        return { ...existing, quantity: clamped };
      }
    }
    return existing;
  });

  if (changed) {
    commit(next);
  }
}

export function removeItem(productId: string, variantId: string): void {
  ensureInitialized();
  const next = currentItems.filter(
    (existing) => !(existing.productId === productId && existing.variantId === variantId),
  );
  if (next.length !== currentItems.length) {
    commit(next);
  }
}

export function replaceItems(items: CartItem[]): void {
  ensureInitialized();
  const parsed = CartItemsSchema.safeParse(items);
  if (!parsed.success) {
    return;
  }
  commit(parsed.data);
}

export function clear(): void {
  ensureInitialized();
  commit(EMPTY_ITEMS);
}

/** Test utility to reset module-level cart cache without touching unrelated listeners. */
export function __resetCartStoreForTests(): void {
  currentItems = EMPTY_ITEMS;
  initialized = false;
  listeners.clear();
  if (typeof window !== "undefined" && storageListenerAttached) {
    window.removeEventListener("storage", handleStorageEvent);
    storageListenerAttached = false;
  }
}
