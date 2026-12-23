import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StoryContent } from "@/config/home";

export interface StorySectionProps {
  story: StoryContent;
}

export function StorySection({ story }: StorySectionProps) {
  return (
    <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12">
      <div className="relative aspect-[8/9] w-full overflow-hidden rounded-lg bg-muted">
        <Image
          src={story.image}
          alt={story.imageAlt}
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          unoptimized={story.image.endsWith(".svg")}
          className="object-cover"
        />
      </div>

      <div className="space-y-4">
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">{story.eyebrow}</p>
        <h2 className="font-heading text-3xl font-semibold tracking-tight text-primary md:text-4xl">
          {story.title}
        </h2>
        <div className="space-y-3 text-base leading-relaxed text-muted-foreground">
          {story.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <div className="pt-2">
          <Button asChild variant="link" className="h-11 px-0 text-base">
            <Link href={story.ctaHref}>
              <span>{story.ctaLabel}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
