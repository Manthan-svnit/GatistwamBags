import Link from "next/link";
import { ListingContainer } from "@/components/layout/listing-container";
import { CategoryBubbleRow } from "@/components/shop/category-bubble";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { catalog } from "@/lib/catalog";

export default async function NotFound() {
  const categories = await catalog.getCategories();

  return (
    <ListingContainer className="py-16 md:py-24">
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <p className="font-heading text-6xl font-bold text-primary sm:text-7xl">404</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
          We could not find that page
        </h1>
        <p className="text-base text-muted-foreground">
          The page you are looking for may have moved or no longer exists. Try searching or browse
          our categories below.
        </p>

        <form action="/search" method="GET" className="mx-auto flex max-w-md gap-2">
          <Label htmlFor="not-found-search" className="sr-only">
            Search products
          </Label>
          <Input
            id="not-found-search"
            name="q"
            type="search"
            placeholder="Search bags..."
            className="h-11 flex-1"
          />
          <Button type="submit">Search</Button>
        </form>

        <div>
          <Button asChild variant="outline">
            <Link href="/">Go to the home page</Link>
          </Button>
        </div>
      </div>

      <div className="mt-14">
        <CategoryBubbleRow categories={categories} />
      </div>
    </ListingContainer>
  );
}
