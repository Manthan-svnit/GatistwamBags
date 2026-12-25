import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CollectionBannerItem } from "@/config/home";

export interface CollectionBannersProps {
  banners: CollectionBannerItem[];
}

export function CollectionBanners({ banners }: CollectionBannersProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
      {banners.map((banner) => {
        const imageSrc = banner.image.trim() || "/placeholders/category-1.svg";
        return (
          <Link
            key={banner.href}
            href={banner.href}
            className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
              <Image
                src={imageSrc}
                alt={banner.title}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                unoptimized={imageSrc.endsWith(".svg")}
                className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col gap-1.5 bg-card-tint p-5">
              <h3 className="font-heading text-lg font-semibold text-primary">{banner.title}</h3>
              <p className="text-sm text-muted-foreground">{banner.text}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-semibold text-brand">
                <span>Shop now</span>
                <ArrowRight
                  className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
