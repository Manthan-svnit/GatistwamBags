import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { shippingReturnsHighlights } from "@/config/product-page";
import type { Product } from "@/lib/catalog";

export interface ProductAccordionsProps {
  product: Product;
}

export function ProductAccordions({ product }: ProductAccordionsProps) {
  return (
    <Accordion type="single" collapsible defaultValue="description" className="border-t border-border">
      <AccordionItem value="description">
        <AccordionTrigger>Description</AccordionTrigger>
        <AccordionContent>
          <p className="leading-relaxed text-muted-foreground">{product.description}</p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="material-care">
        <AccordionTrigger>Material and care</AccordionTrigger>
        <AccordionContent>
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="font-semibold text-foreground">Material</dt>
              <dd className="text-muted-foreground">{product.material}</dd>
            </div>
            <div>
              <dt className="font-semibold text-foreground">Care</dt>
              <dd className="text-muted-foreground">{product.care}</dd>
            </div>
          </dl>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="dimensions">
        <AccordionTrigger>Dimensions</AccordionTrigger>
        <AccordionContent>
          <p className="text-muted-foreground">{product.dimensions}</p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="shipping-returns">
        <AccordionTrigger>Shipping and returns</AccordionTrigger>
        <AccordionContent>
          <div className="space-y-3 text-muted-foreground">
            <ul className="list-disc space-y-1 pl-5">
              {shippingReturnsHighlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-4 pt-1 text-sm">
              <Link href="/policies/shipping" className="font-medium text-primary hover:text-brand">
                Shipping policy
              </Link>
              <Link href="/policies/returns" className="font-medium text-primary hover:text-brand">
                Returns and refunds
              </Link>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
