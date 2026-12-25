import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "@/components/ui/stars";
import {
  getDisplayPrice,
  getPriceRange,
  isProductInStock,
  type Product,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { getBadgeLabel, getCardBadges } from "./product-badges";
import { QuickAddButton } from "./quick-add-button";
import { WishlistButton } from "./wishlist-button";

export interface ProductCardProps {
  product: Product;
  variant?: "standard" | "compact";
  priority?: boolean;
  className?: string;
}

const IMAGE_SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

const overlayBadgeClasses: Record<string, string> = {
  handmade: "bg-card text-brand shadow-sm ring-1 ring-card-border",
  eco: "bg-card text-success shadow-sm ring-1 ring-card-border",
  lowStock: "bg-card text-foreground shadow-sm ring-1 ring-card-border",
};

export function ProductCard({
  product,
  variant = "standard",
  priority = false,
  className,
}: ProductCardProps) {
  const isCompact = variant === "compact";
  const inStock = isProductInStock(product);
  const badges = getCardBadges(product);
  const displayPrice = getDisplayPrice(product);
  const priceRange = getPriceRange(product);
  const primaryImage = product.images[0]?.src.trim() ? product.images[0] : undefined;
  const secondaryImage = product.images[1]?.src.trim() ? product.images[1] : undefined;
  const singleVariant = product.variants.length === 1;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg border border-dashed border-card-border bg-card-tint transition-[transform,box-shadow] focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background hover:shadow-md motion-safe:hover:-translate-y-0.5",
        className,
      )}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
        {primaryImage ? (
          <>
            <Image
              src={primaryImage.src}
              alt={primaryImage.alt}
              fill
              sizes={IMAGE_SIZES}
              priority={priority}
              unoptimized={primaryImage.src.endsWith(".svg")}
              className={cn(
                "object-cover transition-opacity duration-300",
                !inStock && "opacity-60",
                secondaryImage && "group-hover:md:opacity-0",
              )}
            />
            {secondaryImage && (
              <Image
                src={secondaryImage.src}
                alt={secondaryImage.alt}
                fill
                sizes={IMAGE_SIZES}
                loading="lazy"
                unoptimized={secondaryImage.src.endsWith(".svg")}
                className={cn(
                  "object-cover opacity-0 transition-opacity duration-300",
                  inStock ? "group-hover:md:opacity-100" : "group-hover:md:opacity-60",
                )}
              />
            )}
          </>
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ShoppingBag className="size-10" aria-hidden="true" />
          </div>
        )}

        {badges.length > 0 && (
          <div className="pointer-events-none absolute top-2 left-2 z-10 flex flex-col items-start gap-1">
            {badges.map((kind) => (
              <Badge key={kind} variant={kind} className={overlayBadgeClasses[kind]}>
                {getBadgeLabel(kind, product)}
              </Badge>
            ))}
          </div>
        )}

        <div className="absolute top-1.5 right-1.5 z-10">
          <WishlistButton productId={product.id} productName={product.name} />
        </div>
      </div>

      <div className={cn("flex flex-1 flex-col gap-2", isCompact ? "p-2.5 sm:p-3" : "p-3 sm:p-4")}>
        <h3 className="min-h-[2.75rem] line-clamp-2 font-heading text-base leading-snug font-medium text-primary">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h3>

        {!isCompact &&
          (product.rating.count > 0 ? (
            <Stars rating={product.rating.average} count={product.rating.count} size="sm" />
          ) : (
            <div className="h-5" aria-hidden="true" />
          ))}

        <Price
          amountInPaise={displayPrice.pricePaise}
          mrpInPaise={displayPrice.mrpPaise}
          prefix={priceRange.hasRange ? "From" : undefined}
          size={isCompact ? "sm" : "md"}
          showDiscountPill={false}
        />

        {!isCompact && (
          <div className="relative z-10 mt-auto pt-1">
            {!inStock ? (
              <Button type="button" variant="outline" disabled className="w-full lg:h-10 lg:text-sm">
                Sold out
              </Button>
            ) : singleVariant ? (
              <QuickAddButton
                productId={product.id}
                variantId={product.variants[0].id}
                className="lg:h-10 lg:text-sm"
              />
            ) : (
              <Button asChild variant="outline" className="w-full lg:h-10 lg:text-sm">
                <Link href={`/products/${product.slug}`}>View options</Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function ProductCardSkeleton({
  variant = "standard",
  className,
}: {
  variant?: "standard" | "compact";
  className?: string;
}) {
  const isCompact = variant === "compact";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-lg border border-dashed border-card-border bg-card-tint",
        className,
      )}
    >
      <Skeleton className="aspect-[4/5] w-full rounded-none" />
      <div className={cn("flex flex-1 flex-col gap-2", isCompact ? "p-2.5 sm:p-3" : "p-3 sm:p-4")}>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="h-5 w-1/3" />
        {!isCompact && <Skeleton className="mt-auto h-11 w-full" />}
      </div>
    </div>
  );
}
