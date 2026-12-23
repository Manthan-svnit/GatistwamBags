import { z } from "zod";
import { maxWishlistItems, wishlistStorageKey } from "@/config/shop";

export const WishlistIdsSchema = z.array(z.string().min(1).max(64)).max(maxWishlistItems);

const EMPTY_IDS: string[] = [];

type Listener = () => void;

let currentIds: string[] = EMPTY_IDS;
let initialized = false;
let storageListenerAttached = false;
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function dedupe(ids: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique.slice(0, maxWishlistItems);
}

function readFromStorage(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_IDS;
  }

  try {
    const raw = window.localStorage.getItem(wishlistStorageKey);
    if (!raw) return EMPTY_IDS;
    const json: unknown = JSON.parse(raw);
    const parsed = WishlistIdsSchema.safeParse(json);
    if (!parsed.success) return EMPTY_IDS;
    const normalized = dedupe(parsed.data);
    return normalized.length === 0 ? EMPTY_IDS : normalized;
  } catch {
    return EMPTY_IDS;
  }
}

function writeToStorage(ids: string[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(wishlistStorageKey);
    } else {
      window.localStorage.setItem(wishlistStorageKey, JSON.stringify(ids));
    }
  } catch {
    // Storage may be blocked or full; keep in-memory state.
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== wishlistStorageKey && event.key !== null) {
    return;
  }
  currentIds = readFromStorage();
  emit();
}

function ensureInitialized(): void {
  if (typeof window === "undefined") {
    return;
  }

  if (!initialized) {
    currentIds = readFromStorage();
    initialized = true;
  }

  if (!storageListenerAttached) {
    window.addEventListener("storage", handleStorageEvent);
    storageListenerAttached = true;
  }
}

function commit(nextIds: string[]): void {
  currentIds = nextIds.length === 0 ? EMPTY_IDS : nextIds;
  initialized = true;
  writeToStorage(currentIds);
  emit();
}

export function getIds(): string[] {
  ensureInitialized();
  return currentIds;
}

export function getServerSnapshot(): string[] {
  return EMPTY_IDS;
}

export function subscribe(listener: Listener): () => void {
  ensureInitialized();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function has(id: string): boolean {
  ensureInitialized();
  return currentIds.includes(id);
}

export function add(id: string): void {
  ensureInitialized();
  if (!id || id.length > 64 || currentIds.includes(id)) {
    return;
  }
  const next = [id, ...currentIds].slice(0, maxWishlistItems);
  commit(next);
}

export function remove(id: string): void {
  ensureInitialized();
  const next = currentIds.filter((existing) => existing !== id);
  if (next.length !== currentIds.length) {
    commit(next);
  }
}

export function toggle(id: string): boolean {
  ensureInitialized();
  if (currentIds.includes(id)) {
    remove(id);
    return false;
  }
  add(id);
  return true;
}

export function replace(ids: string[]): void {
  ensureInitialized();
  const parsed = WishlistIdsSchema.safeParse(ids);
  if (!parsed.success) {
    return;
  }
  commit(dedupe(parsed.data));
}

export function clear(): void {
  ensureInitialized();
  commit(EMPTY_IDS);
}

/** Test utility to reset module-level wishlist cache. */
export function __resetWishlistStoreForTests(): void {
  currentIds = EMPTY_IDS;
  initialized = false;
  listeners.clear();
  if (typeof window !== "undefined" && storageListenerAttached) {
    window.removeEventListener("storage", handleStorageEvent);
    storageListenerAttached = false;
  }
}
