import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface CategoryBubbleProps {
  category: Category;
  className?: string;
}

const CATEGORY_PLACEHOLDER_IMAGE = "/placeholders/category-1.svg";

export function CategoryBubble({ category, className }: CategoryBubbleProps) {
  const imageSrc = category.image.trim() || CATEGORY_PLACEHOLDER_IMAGE;

  return (
    <Link
      href={`/collections/${category.slug}`}
      className={cn(
        "group flex w-24 shrink-0 flex-col items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none sm:w-28",
        className,
      )}
    >
      <div className="relative size-24 rounded-full border-2 border-dotted border-primary p-1 transition-colors group-hover:border-brand sm:size-28">
        <div className="relative size-full overflow-hidden rounded-full bg-muted">
          <Image
            src={imageSrc}
            alt=""
            fill
            sizes="112px"
            unoptimized={imageSrc.endsWith(".svg")}
            className="object-cover transition-transform duration-200 motion-safe:group-hover:scale-105"
          />
        </div>
      </div>
      <span className="line-clamp-2 text-center text-sm font-medium text-foreground group-hover:text-primary">
        {category.name}
      </span>
    </Link>
  );
}

export function CategoryBubbleRow({
  categories,
  className,
}: {
  categories: Category[];
  className?: string;
}) {
  return (
    <nav aria-label="Shop by category" className={className}>
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:flex-wrap md:justify-center md:gap-6 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        {categories.map((category) => (
          <li key={category.id} className="shrink-0 snap-start">
            <CategoryBubble category={category} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
