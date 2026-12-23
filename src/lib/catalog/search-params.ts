import { z } from "zod";
import type { ListProductsOptions, ProductSort } from "./repository";

export const SORT_VALUES = [
  "featured",
  "best-selling",
  "price-asc",
  "price-desc",
  "newest",
] as const;

export const sortSchema = z.enum(SORT_VALUES);

const wholeRupeeSchema = z
  .string()
  .trim()
  .regex(/^\d+$/)
  .transform((value) => Number.parseInt(value, 10))
  .pipe(z.number().int().min(0).max(1_000_000));

const pageSchema = z
  .string()
  .trim()
  .regex(/^\d+$/)
  .transform((value) => Number.parseInt(value, 10))
  .pipe(z.number().int().min(1).max(999));

const materialSchema = z.string().trim().min(1).max(40);
const querySchema = z.string().trim().min(1).max(80);

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface ListingState {
  sort: ProductSort;
  minRupees?: number;
  maxRupees?: number;
  material?: string;
  inStockOnly: boolean;
  page: number;
  q?: string;
}

export interface ParsedListingParams {
  state: ListingState;
  options: ListProductsOptions;
}

export type ListingStateKey = keyof ListingState;

function getFirst(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function safeParseOrUndefined<T>(schema: z.ZodType<T>, raw: string | undefined): T | undefined {
  if (raw === undefined) return undefined;
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

export function parseListingParams(
  raw: RawSearchParams,
  config: { defaultSort?: ProductSort; pageSize?: number } = {},
): ParsedListingParams {
  const defaultSort = config.defaultSort ?? "featured";
  const pageSize = config.pageSize ?? 12;

  const sort = safeParseOrUndefined(sortSchema, getFirst(raw.sort)) ?? defaultSort;
  const minRupees = safeParseOrUndefined(wholeRupeeSchema, getFirst(raw.min));
  const maxRupees = safeParseOrUndefined(wholeRupeeSchema, getFirst(raw.max));
  const material = safeParseOrUndefined(materialSchema, getFirst(raw.material));
  const inStockOnly = getFirst(raw.instock) === "1";
  const page = safeParseOrUndefined(pageSchema, getFirst(raw.page)) ?? 1;
  const q = safeParseOrUndefined(querySchema, getFirst(raw.q));

  const state: ListingState = {
    sort,
    ...(minRupees !== undefined ? { minRupees } : {}),
    ...(maxRupees !== undefined ? { maxRupees } : {}),
    ...(material !== undefined ? { material } : {}),
    inStockOnly,
    page,
    ...(q !== undefined ? { q } : {}),
  };

  const options: ListProductsOptions = {
    sort,
    ...(minRupees !== undefined ? { minPaise: minRupees * 100 } : {}),
    ...(maxRupees !== undefined ? { maxPaise: maxRupees * 100 } : {}),
    ...(material !== undefined ? { material } : {}),
    ...(inStockOnly ? { inStockOnly: true } : {}),
    ...(q !== undefined ? { query: q } : {}),
    page,
    pageSize,
  };

  return { state, options };
}

export function buildListingHref(
  basePath: string,
  state: ListingState,
  overrides?: Partial<ListingState>,
  removeKeys?: ListingStateKey[],
  config?: { defaultSort?: ProductSort },
): string {
  const defaultSort = config?.defaultSort ?? "featured";

  const merged: ListingState = {
    ...state,
    ...overrides,
  };

  if (removeKeys && removeKeys.length > 0) {
    for (const key of removeKeys) {
      if (key === "inStockOnly") {
        merged.inStockOnly = false;
      } else if (key === "page") {
        merged.page = 1;
      } else if (key === "sort") {
        merged.sort = defaultSort;
      } else {
        delete merged[key];
      }
    }
  }

  const hasNonPageOverride =
    overrides !== undefined && Object.keys(overrides).some((key) => key !== "page");
  const hasRemovals = removeKeys !== undefined && removeKeys.length > 0;
  const pageExplicit = overrides !== undefined && overrides.page !== undefined;

  if ((hasNonPageOverride || hasRemovals) && !pageExplicit) {
    merged.page = 1;
  }

  const params = new URLSearchParams();

  // Keep parameter order stable: q, sort, min, max, material, instock, page.
  if (merged.q && merged.q.trim().length > 0) {
    params.set("q", merged.q.trim());
  }
  if (merged.sort && merged.sort !== defaultSort) {
    params.set("sort", merged.sort);
  }
  if (merged.minRupees !== undefined) {
    params.set("min", String(merged.minRupees));
  }
  if (merged.maxRupees !== undefined) {
    params.set("max", String(merged.maxRupees));
  }
  if (merged.material && merged.material.trim().length > 0) {
    params.set("material", merged.material.trim());
  }
  if (merged.inStockOnly) {
    params.set("instock", "1");
  }
  if (merged.page > 1) {
    params.set("page", String(merged.page));
  }

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export function countActiveFilters(state: ListingState): number {
  let count = 0;
  if (state.minRupees !== undefined || state.maxRupees !== undefined) count += 1;
  if (state.material) count += 1;
  if (state.inStockOnly) count += 1;
  return count;
}
