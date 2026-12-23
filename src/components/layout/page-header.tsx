import type { ReactNode } from "react";
import { ListingContainer } from "@/components/layout/listing-container";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: ReactNode;
  description?: string;
  breadcrumbs: BreadcrumbItem[];
  className?: string;
}

export function PageHeader({ title, description, breadcrumbs, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "border-b border-card-border bg-gradient-to-r from-card-tint to-brand-soft/50",
        className,
      )}
    >
      <ListingContainer className="py-6 md:py-10">
        <Breadcrumbs items={breadcrumbs} className="mb-4" />
        <div className="space-y-3">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-primary md:text-4xl lg:text-5xl">
            {title}
          </h1>
          {description && (
            <p className="max-w-2xl text-base text-muted-foreground md:text-lg">{description}</p>
          )}
        </div>
      </ListingContainer>
    </div>
  );
}
