import { describe, expect, it } from "vitest";
import { getServerEnv, readCatalogSource } from "@/lib/server-env";
import { sampleCatalog } from "./repository";
import { isSupabaseCatalogEnabled, selectCatalogRepository } from "./select-source";
import { SupabaseCatalogRepository, type SupabaseQueryClient } from "./supabase-source";

const fakeClient: SupabaseQueryClient = {
  from() {
    const builder = {
      eq: () => builder,
      in: () => builder,
      then<TResult1, TResult2>(
        onfulfilled?:
          | ((value: { data: unknown[]; error: null }) => TResult1 | PromiseLike<TResult1>)
          | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
      ) {
        return Promise.resolve({ data: [] as unknown[], error: null }).then(onfulfilled, onrejected);
      },
    };
    return {
      select: () => builder as never,
    };
  },
};

describe("catalog source selection & server-env", () => {
  it("defaults to sample data without requiring Supabase environment variables", () => {
    expect(readCatalogSource({})).toBe("sample");
    expect(readCatalogSource({ CATALOG_SOURCE: "" })).toBe("sample");
    expect(readCatalogSource({ CATALOG_SOURCE: "SUPABASE" })).toBe("sample");
    expect(readCatalogSource({ CATALOG_SOURCE: "postgres" })).toBe("sample");

    expect(getServerEnv({})).toEqual({ CATALOG_SOURCE: "sample" });
    expect(isSupabaseCatalogEnabled({})).toBe(false);
    expect(selectCatalogRepository({ env: {} })).toBe(sampleCatalog);
  });

  it("validates Supabase env vars only when CATALOG_SOURCE is exactly 'supabase'", () => {
    expect(() => getServerEnv({ CATALOG_SOURCE: "supabase" })).toThrow();
    expect(() =>
      getServerEnv({
        CATALOG_SOURCE: "supabase",
        SUPABASE_URL: "not-a-url",
        SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toThrow();
    expect(() =>
      getServerEnv({
        CATALOG_SOURCE: "supabase",
        SUPABASE_URL: "postgresql://user:pass@host/db",
        SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toThrow();
    expect(() =>
      getServerEnv({
        CATALOG_SOURCE: "supabase",
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_ANON_KEY: "",
      }),
    ).toThrow();

    expect(
      getServerEnv({
        CATALOG_SOURCE: "supabase",
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toEqual({
      CATALOG_SOURCE: "supabase",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "anon-key",
    });
  });

  it("selects SupabaseCatalogRepository when CATALOG_SOURCE is 'supabase'", () => {
    const repo = selectCatalogRepository({
      env: { CATALOG_SOURCE: "supabase" },
      supabaseClient: fakeClient,
    });

    expect(isSupabaseCatalogEnabled({ CATALOG_SOURCE: "supabase" })).toBe(true);
    expect(repo).toBeInstanceOf(SupabaseCatalogRepository);
  });
});
