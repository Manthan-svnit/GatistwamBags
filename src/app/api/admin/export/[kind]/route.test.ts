import { beforeEach, describe, expect, it, vi } from "vitest";

const getUserMock = vi.fn();
const maybeSingleMock = vi.fn();
const aalMock = vi.fn();
const orderMock = vi.fn();

vi.mock("@/lib/auth/supabase-server", () => ({
  createSupabaseRouteClient: async () => ({
    auth: {
      getUser: getUserMock,
      mfa: {
        getAuthenticatorAssuranceLevel: aalMock,
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: maybeSingleMock,
        }),
        order: orderMock,
      }),
    }),
  }),
}));

describe("GET /api/admin/export/[kind]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    aalMock.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal1" },
      error: null,
    });
    orderMock.mockResolvedValue({ data: [], error: null });
  });

  it("rejects guests (401), non-admin customers (403), and invalid kind (400)", async () => {
    const { GET } = await import("./route");

    const badKind = await GET(new Request("https://gatistwam.in/api/admin/export/users"), {
      params: Promise.resolve({ kind: "users" }),
    });
    expect(badKind.status).toBe(400);

    getUserMock.mockResolvedValueOnce({ data: { user: null }, error: null });
    const guest = await GET(new Request("https://gatistwam.in/api/admin/export/orders"), {
      params: Promise.resolve({ kind: "orders" }),
    });
    expect(guest.status).toBe(401);

    getUserMock.mockResolvedValueOnce({ data: { user: { id: "u-shopper" } }, error: null });
    maybeSingleMock.mockResolvedValueOnce({ data: null, error: null });
    const shopper = await GET(new Request("https://gatistwam.in/api/admin/export/orders"), {
      params: Promise.resolve({ kind: "orders" }),
    });
    expect(shopper.status).toBe(403);
  });

  it("blocks admins with 2FA enabled who have not verified aal2", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "u-admin" } }, error: null });
    maybeSingleMock.mockResolvedValue({
      data: { user_id: "u-admin", email: "owner@gatistwam.in", role: "owner" },
      error: null,
    });
    aalMock.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });

    const { GET } = await import("./route");
    const res = await GET(new Request("https://gatistwam.in/api/admin/export/orders"), {
      params: Promise.resolve({ kind: "orders" }),
    });
    expect(res.status).toBe(403);
  });

  it("returns safe CSV attachment headers for verified admins", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "u-admin" } }, error: null });
    maybeSingleMock.mockResolvedValue({
      data: { user_id: "u-admin", email: "owner@gatistwam.in", role: "owner" },
      error: null,
    });

    const { GET } = await import("./route");
    const res = await GET(new Request("https://gatistwam.in/api/admin/export/orders"), {
      params: Promise.resolve({ kind: "orders" }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("gatistwam-orders-export.csv");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
