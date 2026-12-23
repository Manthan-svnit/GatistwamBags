import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { products } from "@/lib/catalog/data/products";
import { resolveWishlistAction } from "@/lib/wishlist/actions";
import { __resetWishlistStoreForTests, add, getIds } from "@/lib/wishlist/store";
import { WishlistContents } from "./wishlist-contents";

vi.mock("@/lib/wishlist/actions", () => ({
  resolveWishlistAction: vi.fn(),
}));

vi.mock("sonner", () => {
  const fn = vi.fn();
  return {
    toast: Object.assign(fn, {
      success: vi.fn(),
      info: vi.fn(),
      error: vi.fn(),
    }),
  };
});

const mockedAction = vi.mocked(resolveWishlistAction);
const p1 = products.find((p) => p.id === "prod-01")!;
const p2 = products.find((p) => p.id === "prod-02")!;

describe("WishlistContents", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
    mockedAction.mockReset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.localStorage.clear();
    __resetWishlistStoreForTests();
  });

  it("renders empty state when wishlist is empty", () => {
    render(<WishlistContents />);
    expect(screen.getByRole("heading", { name: "Your wishlist is empty" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start shopping" })).toHaveAttribute(
      "href",
      "/collections/all",
    );
  });

  it("renders saved items, removes immediately, and handles Clear all dialog", async () => {
    add(p2.id);
    add(p1.id);
    mockedAction.mockResolvedValue({ ok: true, products: [p1, p2] });

    render(<WishlistContents />);
    expect(await screen.findByText(p1.name)).toBeInTheDocument();
    expect(screen.getByText(p2.name)).toBeInTheDocument();
    expect(screen.getByText("2 saved items")).toBeInTheDocument();

    // Remove p1 immediately via its heart button
    fireEvent.click(screen.getByRole("button", { name: `Remove ${p1.name} from wishlist` }));
    expect(screen.queryByText(p1.name)).not.toBeInTheDocument();
    expect(getIds()).toEqual([p2.id]);

    // Clear all dialog Cancel -> keeps items
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(getIds()).toEqual([p2.id]);

    // Clear all dialog Remove all -> clears
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove all" }));
    expect(getIds()).toEqual([]);
  });

  it("drops unknown ids with an info toast", async () => {
    add("unknown-id");
    add(p1.id);
    mockedAction.mockResolvedValueOnce({ ok: true, products: [p1] });

    render(<WishlistContents />);
    await waitFor(() => {
      expect(getIds()).toEqual([p1.id]);
    });
    expect(toast.info).toHaveBeenCalledWith(
      "Some saved items are no longer available and were removed.",
    );
  });

  it("shows error state and retries on click", async () => {
    add(p1.id);
    mockedAction
      .mockResolvedValueOnce({ ok: false, error: "invalid" })
      .mockResolvedValueOnce({ ok: true, products: [p1] });

    render(<WishlistContents />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your wishlist. Please try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(p1.name)).toBeInTheDocument();
  });

  it("ignores stale slower responses", async () => {
    let resolveFirst!: (value: Awaited<ReturnType<typeof resolveWishlistAction>>) => void;
    let resolveSecond!: (value: Awaited<ReturnType<typeof resolveWishlistAction>>) => void;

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

    add(p1.id);
    render(<WishlistContents />);

    act(() => add(p2.id));

    await act(async () => {
      resolveSecond({ ok: true, products: [p2, p1] });
    });
    expect(await screen.findByText(p2.name)).toBeInTheDocument();

    await act(async () => {
      resolveFirst({ ok: true, products: [p1] });
    });
    expect(screen.getByText(p2.name)).toBeInTheDocument();
  });
});
