import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ListingContainer } from "@/components/layout/listing-container";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import type { Category } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface CollectionHeroProps {
  title: ReactNode;
  description?: string;
  breadcrumbs: BreadcrumbItem[];
  productCount?: number;
  image?: { src: string; alt?: string };
  categories: Category[];
  currentKey?: "all" | "new" | string | null;
}

export function CollectionHero({
  title,
  description,
  breadcrumbs,
  productCount,
  image,
  categories,
  currentKey = null,
}: CollectionHeroProps) {
  const chipBase =
    "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap snap-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
  const chipDefault = "border-card-border bg-card text-primary hover:bg-brand-soft";
  const chipCurrent = "border-primary bg-primary text-primary-foreground";

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="border-b border-card-border bg-gradient-to-r from-card-tint to-brand-soft/50">
      <ListingContainer className="py-6 md:py-10">
        <Breadcrumbs items={breadcrumbs} className="mb-4" />

        <div className="flex items-center justify-between gap-8">
          <div className="min-w-0 space-y-3">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-primary md:text-4xl lg:text-5xl">
              {title}
            </h1>
            {description && (
              <p className="max-w-2xl text-base text-muted-foreground md:text-lg">{description}</p>
            )}
            {productCount !== undefined && (
              <p className="inline-flex rounded-full border border-card-border bg-card px-3 py-1 text-sm font-medium text-foreground">
                {productCount} {productCount === 1 ? "product" : "products"}
              </p>
            )}
          </div>

          {image && (() => {
            const imageSrc = image.src.trim() || "/placeholders/category-1.svg";
            return (
              <div className="hidden shrink-0 md:block">
                <div className="relative size-32 rounded-full border-2 border-dotted border-primary p-1 lg:size-40">
                  <div className="relative size-full overflow-hidden rounded-full bg-muted">
                    <Image
                      src={imageSrc}
                      alt=""
                      fill
                      sizes="160px"
                      unoptimized={imageSrc.endsWith(".svg")}
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        <nav aria-label="Browse categories">
          <ul className="mt-6 flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <li>
              <Link
                href="/collections/all"
                aria-current={currentKey === "all" ? "page" : undefined}
                className={cn(chipBase, currentKey === "all" ? chipCurrent : chipDefault)}
              >
                All products
              </Link>
            </li>
            <li>
              <Link
                href="/new"
                aria-current={currentKey === "new" ? "page" : undefined}
                className={cn(chipBase, currentKey === "new" ? chipCurrent : chipDefault)}
              >
                New arrivals
              </Link>
            </li>
            {sortedCategories.map((category) => {
              const isCurrent = currentKey === category.slug;
              return (
                <li key={category.id}>
                  <Link
                    href={`/collections/${category.slug}`}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(chipBase, isCurrent ? chipCurrent : chipDefault)}
                  >
                    {category.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </ListingContainer>
    </div>
  );
}
