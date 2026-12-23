import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Heart, MessageCircle, PackageSearch, ShoppingBag } from "lucide-react";
import { CategoryBubbleRow } from "@/components/shop/category-bubble";
import { ProductCard } from "@/components/shop/product-card";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-grid";
import { SectionHeader as ShopSectionHeader } from "@/components/shop/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Price } from "@/components/ui/price";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Stars } from "@/components/ui/stars";
import { Textarea } from "@/components/ui/textarea";
import { catalog } from "@/lib/catalog";
import { FeedbackToastDemos } from "./_components/feedback-demos";
import { OverlayDemos } from "./_components/overlay-demos";
import { QuantityStepperDemo } from "./_components/quantity-stepper-demo";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

const tocItems = [
  { id: "colours", label: "Colours" },
  { id: "typography", label: "Typography" },
  { id: "buttons", label: "Buttons" },
  { id: "forms", label: "Form controls" },
  { id: "badges", label: "Badges" },
  { id: "rating-price", label: "Rating & price" },
  { id: "quantity-stepper", label: "Quantity stepper" },
  { id: "feedback", label: "Feedback" },
  { id: "overlays", label: "Overlays" },
  { id: "shop-components", label: "Shop components" },
] as const;

const swatches = [
  {
    name: "background",
    className: "bg-background",
    swatchClass: "bg-background border border-border",
    hex: "#FBF9FA",
  },
  {
    name: "foreground",
    className: "bg-foreground",
    swatchClass: "bg-foreground",
    hex: "#1E1B3A",
  },
  {
    name: "card",
    className: "bg-card",
    swatchClass: "bg-card border border-border",
    hex: "#FFFFFF",
  },
  {
    name: "primary",
    className: "bg-primary",
    swatchClass: "bg-primary",
    hex: "#24215F",
  },
  {
    name: "primary-foreground",
    className: "bg-primary-foreground",
    swatchClass: "bg-primary-foreground border border-border",
    hex: "#FFFFFF",
  },
  {
    name: "secondary",
    className: "bg-secondary",
    swatchClass: "bg-secondary border border-border",
    hex: "#F1EEF4",
  },
  {
    name: "muted",
    className: "bg-muted",
    swatchClass: "bg-muted border border-border",
    hex: "#F3EFF2",
  },
  {
    name: "muted-foreground",
    className: "bg-muted-foreground",
    swatchClass: "bg-muted-foreground",
    hex: "#5F5B73",
  },
  {
    name: "accent",
    className: "bg-accent",
    swatchClass: "bg-accent border border-border",
    hex: "#F6E8EF",
  },
  {
    name: "destructive",
    className: "bg-destructive",
    swatchClass: "bg-destructive",
    hex: "#C62828",
  },
  {
    name: "border",
    className: "border-border",
    swatchClass: "bg-border border-2 border-border",
    hex: "#E6E0E6",
  },
  {
    name: "input",
    className: "border-input",
    swatchClass: "bg-input border-2 border-input",
    hex: "#D9D2DA",
  },
  {
    name: "ring",
    className: "border-ring",
    swatchClass: "bg-ring border-2 border-ring",
    hex: "#A01C5C",
  },
  {
    name: "brand",
    className: "bg-brand",
    swatchClass: "bg-brand",
    hex: "#A01C5C",
  },
  {
    name: "brand-soft",
    className: "bg-brand-soft",
    swatchClass: "bg-brand-soft border border-card-border",
    hex: "#F6D9E6",
  },
  {
    name: "card-tint",
    className: "bg-card-tint",
    swatchClass: "bg-card-tint border border-card-border",
    hex: "#F8EFF4",
  },
  {
    name: "card-border",
    className: "border-card-border",
    swatchClass: "bg-card-border border-2 border-card-border",
    hex: "#E3B9CE",
  },
  {
    name: "success",
    className: "bg-success",
    swatchClass: "bg-success",
    hex: "#1F8A5B",
  },
  {
    name: "warning",
    className: "bg-warning",
    swatchClass: "bg-warning",
    hex: "#E0A100",
  },
  {
    name: "whatsapp",
    className: "bg-whatsapp",
    swatchClass: "bg-whatsapp",
    hex: "#25D366",
  },
] as const;

const buttonVariantsList = [
  "default",
  "outline",
  "ghost",
  "link",
  "buy",
  "destructive",
] as const;

const badgeVariantsList = [
  { variant: "default", label: "Default" },
  { variant: "new", label: "New" },
  { variant: "sale", label: "Sale" },
  { variant: "handmade", label: "Handmade" },
  { variant: "eco", label: "Eco" },
  { variant: "lowStock", label: "Low stock" },
  { variant: "soldOut", label: "Sold out" },
] as const;

function SectionHeader({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <div id={id} className="scroll-mt-36 space-y-1">
      <h2 className="text-2xl font-semibold tracking-tight text-primary">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

export default async function StyleguidePage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const [categories, allResult, featured] = await Promise.all([
    catalog.getCategories(),
    catalog.listProducts({ pageSize: 20 }),
    catalog.getFeaturedProducts(8),
  ]);

  const bySlug = new Map(allResult.items.map((product) => [product.slug, product]));
  const requiredSlugs = [
    "everyday-canvas-tote", // 4 images + price range
    "twin-bottle-jute-carrier", // sold out
    "coin-and-card-mini-pouch", // single variant + no reviews
    "gift-favour-drawstring-set", // no reviews + new
  ];
  const requiredProducts = requiredSlugs
    .map((slug) => bySlug.get(slug))
    .filter((product): product is NonNullable<typeof product> => Boolean(product));
  const extraProducts = allResult.items.filter(
    (product) => !requiredSlugs.includes(product.slug),
  );
  const gridProducts = [...requiredProducts, ...extraProducts].slice(0, 8);
  const compactProducts = allResult.items.slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 space-y-2">
        <Badge variant="handmade">Dev only</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          Gatistwam Styleguide
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Visual review of all design tokens, typography, and Phase 1 UI components across states.
          This route returns 404 outside development.
        </p>
      </header>

      <nav
        aria-label="Styleguide sections"
        className="sticky top-16 z-20 -mx-4 mb-8 flex gap-1 overflow-x-auto border-y border-border bg-background/95 px-4 py-2 backdrop-blur"
      >
        {tocItems.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="space-y-12">
        {/* 1. Colours */}
        <section className="space-y-6">
          <SectionHeader
            id="colours"
            title="Colours"
            description="Semantic and brand tokens defined in globals.css; hex values shown as reference labels only."
          />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {swatches.map((swatch) => (
              <div
                key={swatch.name}
                className="overflow-hidden rounded-lg border border-border bg-card"
              >
                <div className={`h-20 w-full ${swatch.swatchClass}`} />
                <div className="space-y-0.5 p-3">
                  <p className="text-sm font-semibold text-foreground">{swatch.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{swatch.className}</p>
                  <p className="font-mono text-xs text-muted-foreground">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <Separator />

        {/* 2. Typography */}
        <section className="space-y-6">
          <SectionHeader
            id="typography"
            title="Typography"
            description="Poppins headings (font-heading) paired with Jost body text (font-sans)."
          />
          <div className="space-y-4">
            <h1 className="text-4xl font-bold tracking-tight text-primary">
              Heading 1 — Crafted with care
            </h1>
            <h2 className="text-3xl font-semibold tracking-tight text-primary">
              Heading 2 — Everyday eco-friendly bags
            </h2>
            <h3 className="text-2xl font-semibold text-foreground">
              Heading 3 — Natural jute & cotton canvas
            </h3>
            <h4 className="text-xl font-medium text-foreground">
              Heading 4 — Stitched in small batches
            </h4>
            <p className="text-base text-foreground">
              Body text (16px Jost): Designed for comfortable everyday carry with sturdy handles,
              generous capacity, and timeless colours.
            </p>
            <p className="text-sm text-muted-foreground">
              Small muted text: Inclusive of all taxes. Ships within 2–3 business days across India.
            </p>
            <p className="text-base">
              Inline link example:{" "}
              <Link
                href="/collections/tote-bags"
                className="font-medium text-primary underline underline-offset-4 hover:text-brand"
              >
                Browse tote bags
              </Link>
              .
            </p>
            <p className="max-w-prose text-base leading-relaxed text-foreground">
              Gatistwam creates handmade eco-friendly bags that replace single-use plastics without
              compromising on durability or warmth. Each piece is cut, stitched, and finished by
              skilled artisans using natural jute, woven cotton canvas, and thoughtfully chosen
              trims. Whether you are heading to the market, commuting to work, or gifting a hamper,
              our bags are built to stay useful season after season while keeping a light footprint.
            </p>
          </div>
        </section>

        <Separator />

        {/* 3. Buttons */}
        <section className="space-y-6">
          <SectionHeader
            id="buttons"
            title="Buttons"
            description="All variants and sizes, plus disabled, loading, and asChild link states."
          />
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Variants (default size, 44px)</h3>
              <div className="flex flex-wrap items-center gap-3">
                {buttonVariantsList.map((variant) => (
                  <Button key={variant} type="button" variant={variant}>
                    {variant}
                  </Button>
                ))}
                <Button type="button" variant="whatsapp" size="icon" aria-label="Chat on WhatsApp">
                  <MessageCircle className="size-5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Sizes</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" size="sm">
                  Small (36px)
                </Button>
                <Button type="button" size="default">
                  Default (44px)
                </Button>
                <Button type="button" size="lg">
                  Large (52px)
                </Button>
                <Button type="button" size="icon" aria-label="Add to wishlist">
                  <Heart className="size-5" aria-hidden="true" />
                </Button>
                <Button type="button" size="icon-sm" aria-label="Small bag icon">
                  <ShoppingBag className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">WhatsApp icon sizes</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="whatsapp" size="icon-sm" aria-label="WhatsApp small">
                  <MessageCircle className="size-4" aria-hidden="true" />
                </Button>
                <Button type="button" variant="whatsapp" size="icon" aria-label="WhatsApp default">
                  <MessageCircle className="size-5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">States</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" disabled>
                  Disabled default
                </Button>
                <Button type="button" variant="buy" disabled>
                  Disabled buy
                </Button>
                <Button type="button" loading>
                  Saving
                </Button>
                <Button type="button" variant="buy" loading>
                  Adding to bag
                </Button>
                <Button asChild variant="outline">
                  <Link href="/new">Link via asChild</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <Separator />

        {/* 4. Form controls */}
        <section className="space-y-6">
          <SectionHeader
            id="forms"
            title="Form controls"
            description="Inputs, textareas, selects, checkboxes, radio groups, and FormField states."
          />
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <FormField
                label="Default input with hint"
                htmlFor="sg-input-default"
                hint="Enter your full name as it should appear on the parcel."
                required
              >
                {(controlProps) => <Input {...controlProps} placeholder="Ananya Sharma" />}
              </FormField>

              <div className="space-y-1.5">
                <Label htmlFor="sg-input-disabled">Disabled input</Label>
                <Input id="sg-input-disabled" disabled defaultValue="Unavailable" />
              </div>

              <FormField
                label="Invalid input with error"
                htmlFor="sg-input-invalid"
                error="Please enter a valid 6-digit pincode."
              >
                {(controlProps) => <Input {...controlProps} defaultValue="123" />}
              </FormField>

              <div className="space-y-1.5">
                <Label htmlFor="sg-textarea-default">Default textarea</Label>
                <Textarea id="sg-textarea-default" placeholder="Add a gift note..." />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sg-textarea-disabled">Disabled textarea</Label>
                <Textarea id="sg-textarea-disabled" disabled defaultValue="Read-only note" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sg-textarea-invalid">Invalid textarea</Label>
                <Textarea
                  id="sg-textarea-invalid"
                  aria-invalid="true"
                  defaultValue="Too short"
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sg-select-default">Select (default)</Label>
                  <Select defaultValue="navy">
                    <SelectTrigger id="sg-select-default" className="w-full">
                      <SelectValue placeholder="Choose a colour" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="navy">Navy</SelectItem>
                      <SelectItem value="raspberry">Raspberry</SelectItem>
                      <SelectItem value="natural">Natural jute</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sg-select-disabled">Select (disabled)</Label>
                  <Select disabled>
                    <SelectTrigger id="sg-select-disabled" className="w-full">
                      <SelectValue placeholder="Out of stock" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="navy">Navy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sg-select-invalid">Select (invalid)</Label>
                  <Select>
                    <SelectTrigger id="sg-select-invalid" aria-invalid="true" className="w-full">
                      <SelectValue placeholder="Please select an option" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gift">Gift wrap</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Checkboxes</h3>
                <div className="flex items-center gap-3">
                  <Checkbox id="sg-cb-default" defaultChecked />
                  <Label htmlFor="sg-cb-default">Checked default</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox id="sg-cb-disabled" disabled />
                  <Label htmlFor="sg-cb-disabled">Disabled</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox id="sg-cb-invalid" aria-invalid="true" />
                  <Label htmlFor="sg-cb-invalid">Invalid (required)</Label>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Radio groups</h3>
                <RadioGroup defaultValue="standard">
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="standard" id="sg-radio-standard" />
                    <Label htmlFor="sg-radio-standard">Standard shipping</Label>
                  </div>
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="express" id="sg-radio-express" />
                    <Label htmlFor="sg-radio-express">Express shipping</Label>
                  </div>
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="pickup" id="sg-radio-pickup" disabled />
                    <Label htmlFor="sg-radio-pickup">Workshop pickup (disabled)</Label>
                  </div>
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="invalid" id="sg-radio-invalid" aria-invalid="true" />
                    <Label htmlFor="sg-radio-invalid">Invalid state</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>
        </section>

        <Separator />

        {/* 5. Badges */}
        <section className="space-y-6">
          <SectionHeader
            id="badges"
            title="Badges"
            description="Uppercase status and attribute pills using semantic brand tokens."
          />
          <div className="flex flex-wrap items-center gap-3">
            {badgeVariantsList.map(({ variant, label }) => (
              <Badge key={variant} variant={variant}>
                {label}
              </Badge>
            ))}
          </div>
        </section>

        <Separator />

        {/* 6. Rating and price */}
        <section className="space-y-6">
          <SectionHeader
            id="rating-price"
            title="Rating and price"
            description="Star ratings (0, 3, 4.5, 5) with/without counts, and INR prices with optional MRP and tax note."
          />
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Stars (md & sm)</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <span className="w-24 text-xs text-muted-foreground">0 (renders empty)</span>
                  <Stars rating={0} />
                </div>
                <div className="flex items-center gap-4">
                  <span className="w-24 text-xs text-muted-foreground">3, no count</span>
                  <Stars rating={3} />
                </div>
                <div className="flex items-center gap-4">
                  <span className="w-24 text-xs text-muted-foreground">3, count 8</span>
                  <Stars rating={3} count={8} size="sm" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="w-24 text-xs text-muted-foreground">4.5, no count</span>
                  <Stars rating={4.5} />
                </div>
                <div className="flex items-center gap-4">
                  <span className="w-24 text-xs text-muted-foreground">4.5, count 26</span>
                  <Stars rating={4.5} count={26} size="md" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="w-24 text-xs text-muted-foreground">4.5, sm</span>
                  <Stars rating={4.5} count={26} size="sm" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="w-24 text-xs text-muted-foreground">5, count 42</span>
                  <Stars rating={5} count={42} />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Price</h3>
              <div className="space-y-4">
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <span className="text-xs text-muted-foreground">sm · plain</span>
                  <Price amountInPaise={129900} size="sm" />
                </div>
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <span className="text-xs text-muted-foreground">md · with MRP</span>
                  <Price amountInPaise={129900} mrpInPaise={159900} size="md" />
                </div>
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <span className="text-xs text-muted-foreground">lg · lakh-scale</span>
                  <Price amountInPaise={12345600} size="lg" />
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs text-muted-foreground">lg · tax note</span>
                  <Price amountInPaise={129900} mrpInPaise={159900} size="lg" showTaxNote />
                </div>
              </div>
            </div>
          </div>
        </section>

        <Separator />

        {/* 7. Quantity stepper */}
        <section className="space-y-6">
          <SectionHeader
            id="quantity-stepper"
            title="Quantity stepper"
            description="Interactive stepper clamped between 1 and 5 with polite live announcement."
          />
          <QuantityStepperDemo />
        </section>

        <Separator />

        {/* 8. Feedback */}
        <section className="space-y-6">
          <SectionHeader
            id="feedback"
            title="Feedback"
            description="Loading spinners, product card skeleton, and Sonner toast triggers."
          />
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Spinners</h3>
                <div className="flex items-center gap-6">
                  <Spinner size="sm" />
                  <Spinner size="md" />
                  <Spinner size="md" label="Loading products" />
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Toasts (Sonner)</h3>
                <FeedbackToastDemos />
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Product card skeleton</h3>
              <div className="max-w-xs space-y-3 rounded-lg border border-border bg-card p-3">
                <Skeleton className="aspect-[4/5] w-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
                <Skeleton className="h-5 w-1/3" />
              </div>
            </div>
          </div>
        </section>

        <Separator />

        {/* 9. Overlays */}
        <section className="space-y-6">
          <SectionHeader
            id="overlays"
            title="Overlays"
            description="Interactive Dialog, right-side Sheet drawer, and three-item Accordion."
          />
          <OverlayDemos />
        </section>

        <Separator />

        {/* 10. Shop components */}
        <section className="space-y-10">
          <SectionHeader
            id="shop-components"
            title="Shop components"
            description="Live catalogue-backed components: ProductGrid, compact row, CategoryBubbleRow, ProductCarousel, skeletons, and EmptyState."
          />

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">
              ProductGrid (8 products incl. sold-out, single-variant, price-range, and no-review)
            </h3>
            <ProductGrid products={gridProducts} aria-label="Sample product grid" />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Compact ProductCard row</h3>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {compactProducts.map((product) => (
                <ProductCard key={product.id} product={product} variant="compact" />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">CategoryBubbleRow</h3>
            <CategoryBubbleRow categories={categories} />
          </div>

          <div className="space-y-4">
            <ShopSectionHeader
              title="Featured bags"
              subtitle="Handpicked cotton, canvas, and jute favourites."
              href="/collections/tote-bags"
            />
            <ProductCarousel products={featured} label="Featured bags carousel" />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">ProductGridSkeleton (count 4)</h3>
            <ProductGridSkeleton count={4} />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">EmptyState</h3>
            <div className="rounded-lg border border-border bg-card px-4">
              <EmptyState
                icon={<PackageSearch className="size-6" />}
                title="No matching bags found"
                description="Try clearing a filter or exploring our latest handmade arrivals."
                action={
                  <Button asChild variant="outline">
                    <Link href="/new">Browse new arrivals</Link>
                  </Button>
                }
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
