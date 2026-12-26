"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Pencil, Plus, RotateCcw, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { archiveProductAction, restoreProductDraftAction } from "@/lib/admin/product-actions";
import type { AdminCategoryOption, AdminProductSummary } from "@/lib/admin/products";
import { formatINR } from "@/lib/money";

export interface ProductsListProps {
  products: AdminProductSummary[];
  categories: AdminCategoryOption[];
  initialQuery: string;
  initialStatus: string;
  initialCategoryId: string;
}

const statusBadgeVariant = {
  published: "eco",
  draft: "handmade",
  archived: "sale",
} as const;

const statusLabel = {
  published: "Published",
  draft: "Draft",
  archived: "Archived",
} as const;

const selectClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

function formatPriceRange(minPaise: number | null, maxPaise: number | null): string {
  if (minPaise === null) return "No price set";
  if (maxPaise !== null && maxPaise > minPaise) {
    return `${formatINR(minPaise)} – ${formatINR(maxPaise)}`;
  }
  return formatINR(minPaise);
}

export function ProductsList({
  products,
  categories,
  initialQuery,
  initialStatus,
  initialCategoryId,
}: ProductsListProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [q, setQ] = React.useState(initialQuery);
  const [status, setStatus] = React.useState(initialStatus);
  const [categoryId, setCategoryId] = React.useState(initialCategoryId);
  const [archiveTarget, setArchiveTarget] = React.useState<AdminProductSummary | null>(null);

  const applyFilters = (next: { q?: string; status?: string; categoryId?: string }) => {
    const params = new URLSearchParams();
    const nextQ = (next.q ?? q).trim();
    const nextStatus = next.status ?? status;
    const nextCat = next.categoryId ?? categoryId;

    if (nextQ) params.set("q", nextQ);
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    if (nextCat && nextCat !== "all") params.set("category", nextCat);

    const qs = params.toString();
    router.push(qs ? `/admin/products?${qs}` : "/admin/products");
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    applyFilters({ q });
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    startTransition(async () => {
      const result = await archiveProductAction(archiveTarget.id, archiveTarget.slug);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setArchiveTarget(null);
      router.refresh();
    });
  };

  const handleRestore = (product: AdminProductSummary) => {
    startTransition(async () => {
      const result = await restoreProductDraftAction(product.id, product.slug);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href="/api/admin/export/products" download>
              Export CSV
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/products/import">Import CSV</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus className="size-4" aria-hidden="true" />
              <span>Add product</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-[1fr_180px_200px_auto] md:items-end"
      >
        <div className="space-y-1">
          <Label htmlFor="admin-prod-search">Search</Label>
          <Input
            id="admin-prod-search"
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search name or slug..."
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="admin-prod-status">Status</Label>
          <select
            id="admin-prod-status"
            value={status}
            onChange={(event) => {
              const nextStatus = event.target.value;
              setStatus(nextStatus);
              applyFilters({ status: nextStatus });
            }}
            className={selectClassName}
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="admin-prod-category">Category</Label>
          <select
            id="admin-prod-category"
            value={categoryId}
            onChange={(event) => {
              const nextCat = event.target.value;
              setCategoryId(nextCat);
              applyFilters({ categoryId: nextCat });
            }}
            className={selectClassName}
          >
            <option value="all">All categories</option>
            <option value="uncategorized">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
                {cat.isActive ? "" : " (hidden)"}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      {products.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="size-6" />}
          title="No products match"
          description="Try clearing filters or add a new product."
          action={
            <Button asChild>
              <Link href="/admin/products/new">Add product</Link>
            </Button>
          }
        />
      ) : (
        <ul aria-label="Products" className="space-y-3">
          {products.map((product) => (
            <li
              key={product.id}
              className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <ShoppingBag className="size-5" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {product.name}
                    </h2>
                    <Badge variant={statusBadgeVariant[product.status]}>
                      {statusLabel[product.status]}
                    </Badge>
                    <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                      {product.categoryName ?? "No category"}
                    </span>
                  </div>

                  <div className="space-y-0.5 text-xs text-muted-foreground">
                    <p className="break-all font-mono">/products/{product.slug}</p>
                    <p className="break-words">
                      {formatPriceRange(product.minPricePaise, product.maxPricePaise)} ·{" "}
                      {product.activeVariantCount}/{product.variantCount} active variants · Stock{" "}
                      {product.totalStock} · {product.imageCount}{" "}
                      {product.imageCount === 1 ? "photo" : "photos"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <Button asChild variant="outline" size="icon">
                  <Link href={`/admin/products/${product.id}`} aria-label={`Edit ${product.name}`}>
                    <Pencil className="size-4" aria-hidden="true" />
                  </Link>
                </Button>

                {product.status === "archived" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Restore ${product.name} to draft`}
                    disabled={isPending}
                    onClick={() => handleRestore(product)}
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Archive ${product.name}`}
                    disabled={isPending}
                    onClick={() => setArchiveTarget(product)}
                    className="text-destructive hover:border-destructive hover:bg-destructive/5 hover:text-destructive"
                  >
                    <Archive className="size-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>Archive product?</DialogTitle>
            <DialogDescription>
              Archiving <strong>{archiveTarget?.name}</strong> hides it from the storefront while
              keeping its variants, photos, and history intact. You can restore it to draft any
              time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setArchiveTarget(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={isPending}
              onClick={handleConfirmArchive}
            >
              Archive product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
