import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildListingHref, type ListingState, type ProductSort } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface ListingPaginationProps {
  basePath: string;
  state: ListingState;
  totalPages: number;
  currentPage: number;
  defaultSort?: ProductSort;
  className?: string;
}

type PageToken = number | "ellipsis";

function getPageTokens(current: number, total: number): PageToken[] {
  const pages = new Set<number>([1, total, current]);
  if (current - 1 >= 1) pages.add(current - 1);
  if (current + 1 <= total) pages.add(current + 1);

  const sorted = Array.from(pages).sort((a, b) => a - b);
  const tokens: PageToken[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      tokens.push("ellipsis");
    }
    tokens.push(sorted[i]);
  }

  return tokens;
}

export function ListingPagination({
  basePath,
  state,
  totalPages,
  currentPage,
  defaultSort = "featured",
  className,
}: ListingPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const tokens = getPageTokens(currentPage, totalPages);
  const isFirst = currentPage <= 1;
  const isLast = currentPage >= totalPages;

  const baseItemClass =
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  return (
    <nav aria-label="Pagination" className={cn("flex justify-center pt-8", className)}>
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>
          {isFirst ? (
            <span
              aria-disabled="true"
              className={cn(
                baseItemClass,
                "cursor-not-allowed border-border text-muted-foreground opacity-50",
              )}
            >
              <ChevronLeft className="mr-1 size-4" aria-hidden="true" />
              <span>Previous</span>
            </span>
          ) : (
            <Link
              href={buildListingHref(
                basePath,
                state,
                { page: currentPage - 1 },
                undefined,
                { defaultSort },
              )}
              className={cn(
                baseItemClass,
                "border-border bg-card text-foreground hover:bg-accent hover:text-primary",
              )}
            >
              <ChevronLeft className="mr-1 size-4" aria-hidden="true" />
              <span>Previous</span>
            </Link>
          )}
        </li>

        {tokens.map((token, index) =>
          token === "ellipsis" ? (
            <li key={`ellipsis-${index}`} aria-hidden="true">
              <span className="inline-flex min-h-11 min-w-9 items-center justify-center text-sm text-muted-foreground">
                …
              </span>
            </li>
          ) : (
            <li key={token}>
              {token === currentPage ? (
                <Link
                  href={buildListingHref(
                    basePath,
                    state,
                    { page: token },
                    undefined,
                    { defaultSort },
                  )}
                  aria-current="page"
                  className={cn(
                    baseItemClass,
                    "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {token}
                </Link>
              ) : (
                <Link
                  href={buildListingHref(
                    basePath,
                    state,
                    { page: token },
                    undefined,
                    { defaultSort },
                  )}
                  className={cn(
                    baseItemClass,
                    "border-border bg-card text-foreground hover:bg-accent hover:text-primary",
                  )}
                >
                  {token}
                </Link>
              )}
            </li>
          ),
        )}

        <li>
          {isLast ? (
            <span
              aria-disabled="true"
              className={cn(
                baseItemClass,
                "cursor-not-allowed border-border text-muted-foreground opacity-50",
              )}
            >
              <span>Next</span>
              <ChevronRight className="ml-1 size-4" aria-hidden="true" />
            </span>
          ) : (
            <Link
              href={buildListingHref(
                basePath,
                state,
                { page: currentPage + 1 },
                undefined,
                { defaultSort },
              )}
              className={cn(
                baseItemClass,
                "border-border bg-card text-foreground hover:bg-accent hover:text-primary",
              )}
            >
              <span>Next</span>
              <ChevronRight className="ml-1 size-4" aria-hidden="true" />
            </Link>
          )}
        </li>
      </ul>
    </nav>
  );
}
