import { Suspense } from "react";
import type { Metadata } from "next";
import { ListingContainer } from "@/components/layout/listing-container";
import { CollectionHero } from "@/components/shop/collection-hero";
import { WishlistContents } from "@/components/wishlist/wishlist-contents";
import { catalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Your wishlist | Gatistwam",
  robots: { index: false, follow: false },
};

const WISHLIST_HERO_PROPS = {
  title: "Your wishlist",
  description: "Bags you have saved, kept on this device.",
  breadcrumbs: [{ label: "Home", href: "/" }, { label: "Wishlist" }],
  currentKey: null,
};

async function WishlistHero() {
  const categories = await catalog.getCategories();
  return <CollectionHero {...WISHLIST_HERO_PROPS} categories={categories} />;
}

export default function WishlistPage() {
  return (
    <div>
      <Suspense fallback={<CollectionHero {...WISHLIST_HERO_PROPS} categories={[]} />}>
        <WishlistHero />
      </Suspense>
      <ListingContainer className="py-8">
        <WishlistContents />
      </ListingContainer>
    </div>
  );
}
