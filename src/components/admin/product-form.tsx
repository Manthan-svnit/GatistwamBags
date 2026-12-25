"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Power, PowerOff } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { slugifyCategoryName } from "@/lib/admin/categories";
import { saveProductAction } from "@/lib/admin/product-actions";
import {
  formatPaiseForInput,
  getPublishBlockers,
  type AdminCategoryOption,
  type AdminProductDetail,
  type ProductStatus,
} from "@/lib/admin/products";

export interface ProductFormProps {
  product?: AdminProductDetail | null;
  categories: AdminCategoryOption[];
}

interface VariantDraft {
  clientKey: string;
  id?: string;
  sku: string;
  label: string;
  color: string;
  size: string;
  priceRupees: string;
  mrpRupees: string;
  stock: string;
  sortOrder: number;
  isActive: boolean;
}

const BADGE_OPTIONS = [
  { value: "new", label: "New" },
  { value: "handmade", label: "Handmade" },
  { value: "eco", label: "Eco-friendly" },
] as const;

const selectClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

function newVariantDraft(index: number): VariantDraft {
  return {
    clientKey: `new-${index}`,
    sku: "",
    label: "",
    color: "",
    size: "",
    priceRupees: "",
    mrpRupees: "",
    stock: "0",
    sortOrder: index,
    isActive: true,
  };
}

export function ProductForm({ product, categories }: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const variantCounterRef = React.useRef(product?.variants.length ?? 1);

  const [name, setName] = React.useState(product?.name ?? "");
  const [slug, setSlug] = React.useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = React.useState(Boolean(product));
  const [categoryId, setCategoryId] = React.useState(product?.categoryId ?? "");
  const [shortDescription, setShortDescription] = React.useState(product?.shortDescription ?? "");
  const [description, setDescription] = React.useState(product?.description ?? "");
  const [material, setMaterial] = React.useState(product?.material ?? "");
  const [dimensions, setDimensions] = React.useState(product?.dimensions ?? "");
  const [care, setCare] = React.useState(product?.care ?? "");
  const [badges, setBadges] = React.useState<string[]>(product?.badges ?? []);
  const [isNew, setIsNew] = React.useState(product?.isNew ?? false);
  const [isFeatured, setIsFeatured] = React.useState(product?.isFeatured ?? false);
  const [isBestSeller, setIsBestSeller] = React.useState(product?.isBestSeller ?? false);
  const [status, setStatus] = React.useState<ProductStatus>(product?.status ?? "draft");

  const [variants, setVariants] = React.useState<VariantDraft[]>(() =>
    product && product.variants.length > 0
      ? product.variants.map((variant, index) => ({
          clientKey: variant.id || `existing-${index}`,
          id: variant.id,
          sku: variant.sku ?? "",
          label: variant.label,
          color: variant.color,
          size: variant.size,
          priceRupees: formatPaiseForInput(variant.pricePaise),
          mrpRupees: formatPaiseForInput(variant.mrpPaise),
          stock: String(variant.stock),
          sortOrder: variant.sortOrder,
          isActive: variant.isActive,
        }))
      : [newVariantDraft(0)],
  );

  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const publishBlockers = getPublishBlockers({
    name,
    slug,
    categoryId: categoryId || null,
    variants: variants.map((v) => ({ isActive: v.isActive, priceRupees: v.priceRupees })),
  });

  const publishedSlugChanged = Boolean(
    product &&
      product.status === "published" &&
      slug.trim() !== "" &&
      slug.trim() !== product.slug,
  );

  const toggleBadge = (badge: string, checked: boolean) => {
    setBadges((prev) =>
      checked ? Array.from(new Set([...prev, badge])) : prev.filter((b) => b !== badge),
    );
  };

  const updateVariant = (clientKey: string, patch: Partial<VariantDraft>) => {
    setVariants((prev) =>
      prev.map((variant) => (variant.clientKey === clientKey ? { ...variant, ...patch } : variant)),
    );
  };

  const addVariant = () => {
    const nextIdx = variantCounterRef.current++;
    setVariants((prev) => [...prev, newVariantDraft(nextIdx)]);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const payload = {
      ...(product?.id ? { id: product.id } : {}),
      name,
      slug,
      categoryId: categoryId || null,
      shortDescription,
      description,
      material,
      dimensions,
      care,
      badges,
      isNew,
      isFeatured,
      isBestSeller,
      status,
      variants: variants.map((variant, index) => ({
        ...(variant.id ? { id: variant.id } : {}),
        sku: variant.sku,
        label: variant.label,
        color: variant.color,
        size: variant.size,
        priceRupees: variant.priceRupees,
        mrpRupees: variant.mrpRupees,
        stock: variant.stock,
        sortOrder: index,
        isActive: variant.isActive,
      })),
    };

    startTransition(async () => {
      const result = await saveProductAction(payload, product?.slug);
      if (!result.ok) {
        setFormError(result.error);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      toast.success(result.message);
      if (!product && result.productId) {
        router.push(`/admin/products/${result.productId}`);
      } else {
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {formError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
        >
          {formError}
        </div>
      )}

      {/* Basic details */}
      <section className="space-y-4 rounded-lg border border-border bg-card p-5">
        <h2 className="font-heading text-lg font-semibold text-primary">Product details</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Name" htmlFor="prod-name" error={fieldErrors.name}>
            {(controlProps) => (
              <Input
                {...controlProps}
                value={name}
                onChange={(event) => {
                  const next = event.target.value;
                  setName(next);
                  if (!product && !slugTouched) {
                    setSlug(slugifyCategoryName(next));
                  }
                }}
                placeholder="Royal X bag"
                required
              />
            )}
          </FormField>

          <div className="space-y-2">
            <FormField
              label="Slug"
              htmlFor="prod-slug"
              hint="Lowercase letters, numbers, and hyphens only."
              error={fieldErrors.slug}
            >
              {(controlProps) => (
                <Input
                  {...controlProps}
                  value={slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                  }}
                  placeholder="royal-x-bag"
                  required
                />
              )}
            </FormField>

            {publishedSlugChanged && product && (
              <div
                role="alert"
                className="rounded-md border border-warning bg-secondary px-3 py-2 text-xs font-medium text-foreground"
              >
                Warning: this product is published. Changing the slug will break existing links to{" "}
                <code>/products/{product.slug}</code>.
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="prod-category">Category</Label>
            <select
              id="prod-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className={selectClassName}
            >
              <option value="">No category (draft only)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                  {cat.isActive ? "" : " (hidden)"}
                </option>
              ))}
            </select>
            {fieldErrors.categoryId && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.categoryId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-status">Status</Label>
            <select
              id="prod-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as ProductStatus)}
              className={selectClassName}
            >
              <option value="draft">Draft (hidden from store)</option>
              <option value="published">Published (live on store)</option>
              <option value="archived">Archived (hidden, kept for history)</option>
            </select>
          </div>
        </div>

        {publishBlockers.length > 0 && (
          <div
            role="status"
            className="rounded-md border border-warning bg-secondary px-4 py-3 text-sm text-foreground"
          >
            <p className="font-semibold">
              {status === "published"
                ? "Cannot publish yet — missing:"
                : "Needed before publishing:"}
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
              {publishBlockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
          </div>
        )}

        <FormField
          label="Short description"
          htmlFor="prod-short-desc"
          error={fieldErrors.shortDescription}
        >
          {(controlProps) => (
            <Textarea
              {...controlProps}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              placeholder="One-sentence summary shown on the product page."
              className="min-h-20"
            />
          )}
        </FormField>

        <FormField label="Description" htmlFor="prod-desc" error={fieldErrors.description}>
          {(controlProps) => (
            <Textarea
              {...controlProps}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Full description and product features."
            />
          )}
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Material" htmlFor="prod-material" error={fieldErrors.material}>
            {(controlProps) => (
              <Input
                {...controlProps}
                value={material}
                onChange={(event) => setMaterial(event.target.value)}
                placeholder="Cotton Canvas"
              />
            )}
          </FormField>
          <FormField label="Dimensions" htmlFor="prod-dimensions" error={fieldErrors.dimensions}>
            {(controlProps) => (
              <Input
                {...controlProps}
                value={dimensions}
                onChange={(event) => setDimensions(event.target.value)}
                placeholder="18 × 16 × 6 inch"
              />
            )}
          </FormField>
          <FormField label="Care" htmlFor="prod-care" error={fieldErrors.care}>
            {(controlProps) => (
              <Input
                {...controlProps}
                value={care}
                onChange={(event) => setCare(event.target.value)}
                placeholder="Spot clean gently"
              />
            )}
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">Badges</legend>
            <div className="flex flex-wrap gap-4">
              {BADGE_OPTIONS.map((opt) => (
                <div key={opt.value} className="flex items-center gap-2">
                  <Checkbox
                    id={`badge-${opt.value}`}
                    checked={badges.includes(opt.value)}
                    onCheckedChange={(checked) => toggleBadge(opt.value, checked === true)}
                  />
                  <Label htmlFor={`badge-${opt.value}`} className="cursor-pointer font-normal">
                    {opt.label}
                  </Label>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">Placement flags</legend>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="flag-new"
                  checked={isNew}
                  onCheckedChange={(checked) => setIsNew(checked === true)}
                />
                <Label htmlFor="flag-new" className="cursor-pointer font-normal">
                  New arrival
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="flag-featured"
                  checked={isFeatured}
                  onCheckedChange={(checked) => setIsFeatured(checked === true)}
                />
                <Label htmlFor="flag-featured" className="cursor-pointer font-normal">
                  Featured
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="flag-best-seller"
                  checked={isBestSeller}
                  onCheckedChange={(checked) => setIsBestSeller(checked === true)}
                />
                <Label htmlFor="flag-best-seller" className="cursor-pointer font-normal">
                  Best seller
                </Label>
              </div>
            </div>
          </fieldset>
        </div>
      </section>

      {/* Existing images (read-only) */}
      <section className="space-y-3 rounded-lg border border-border bg-card p-5">
        <div className="space-y-1">
          <h2 className="font-heading text-lg font-semibold text-primary">Photos (read-only)</h2>
          <p className="text-xs text-muted-foreground">
            Image upload arrives in a future step. Saving this product keeps existing photos
            untouched.
          </p>
        </div>
        {product && product.images.length > 0 ? (
          <ul className="flex flex-wrap gap-3">
            {product.images.map((image) => (
              <li
                key={image.id}
                className="relative size-20 overflow-hidden rounded-md border border-border bg-muted"
              >
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No photos attached yet.</p>
        )}
      </section>

      {/* Variants */}
      <section className="space-y-4 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-semibold text-primary">Variants</h2>
            <p className="text-xs text-muted-foreground">
              Enter prices in rupees (₹). Stored accurately as integer paise on the server.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addVariant}>
            <Plus className="size-4" aria-hidden="true" />
            <span>Add variant</span>
          </Button>
        </div>

        {fieldErrors.variants && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {fieldErrors.variants}
          </p>
        )}

        <div className="space-y-4">
          {variants.map((variant, index) => (
            <div
              key={variant.clientKey}
              className="space-y-4 rounded-md border border-border bg-background p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-primary">
                    Variant {index + 1}
                  </span>
                  <Badge variant={variant.isActive ? "eco" : "handmade"}>
                    {variant.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => updateVariant(variant.clientKey, { isActive: !variant.isActive })}
                >
                  {variant.isActive ? (
                    <>
                      <PowerOff className="size-4" aria-hidden="true" />
                      <span>Deactivate</span>
                    </>
                  ) : (
                    <>
                      <Power className="size-4" aria-hidden="true" />
                      <span>Activate</span>
                    </>
                  )}
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <FormField
                  label="SKU"
                  htmlFor={`var-sku-${variant.clientKey}`}
                  error={fieldErrors[`variants.${index}.sku`]}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      value={variant.sku}
                      onChange={(event) =>
                        updateVariant(variant.clientKey, { sku: event.target.value })
                      }
                      placeholder="GTW-RX-GRN-01"
                    />
                  )}
                </FormField>

                <FormField
                  label="Label"
                  htmlFor={`var-label-${variant.clientKey}`}
                  error={fieldErrors[`variants.${index}.label`]}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      value={variant.label}
                      onChange={(event) =>
                        updateVariant(variant.clientKey, { label: event.target.value })
                      }
                      placeholder="Green / Large"
                    />
                  )}
                </FormField>

                <FormField
                  label="Colour"
                  htmlFor={`var-color-${variant.clientKey}`}
                  error={fieldErrors[`variants.${index}.color`]}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      value={variant.color}
                      onChange={(event) =>
                        updateVariant(variant.clientKey, { color: event.target.value })
                      }
                      placeholder="Green"
                    />
                  )}
                </FormField>

                <FormField
                  label="Size"
                  htmlFor={`var-size-${variant.clientKey}`}
                  error={fieldErrors[`variants.${index}.size`]}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      value={variant.size}
                      onChange={(event) =>
                        updateVariant(variant.clientKey, { size: event.target.value })
                      }
                      placeholder="18×16×6 inch"
                    />
                  )}
                </FormField>

                <FormField
                  label="Price (₹)"
                  htmlFor={`var-price-${variant.clientKey}`}
                  error={fieldErrors[`variants.${index}.priceRupees`]}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      type="text"
                      inputMode="decimal"
                      value={variant.priceRupees}
                      onChange={(event) =>
                        updateVariant(variant.clientKey, { priceRupees: event.target.value })
                      }
                      placeholder="200.00"
                    />
                  )}
                </FormField>

                <FormField
                  label="MRP (₹)"
                  htmlFor={`var-mrp-${variant.clientKey}`}
                  error={fieldErrors[`variants.${index}.mrpRupees`]}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      type="text"
                      inputMode="decimal"
                      value={variant.mrpRupees}
                      onChange={(event) =>
                        updateVariant(variant.clientKey, { mrpRupees: event.target.value })
                      }
                      placeholder="230.00"
                    />
                  )}
                </FormField>

                <FormField
                  label="Stock"
                  htmlFor={`var-stock-${variant.clientKey}`}
                  error={fieldErrors[`variants.${index}.stock`]}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      type="text"
                      inputMode="numeric"
                      value={variant.stock}
                      onChange={(event) =>
                        updateVariant(variant.clientKey, {
                          stock: event.target.value.replace(/[^\d]/g, ""),
                        })
                      }
                      placeholder="0"
                    />
                  )}
                </FormField>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button asChild variant="outline">
          <Link href="/admin/products">Cancel</Link>
        </Button>
        <Button
          type="submit"
          loading={isPending}
          disabled={isPending || (status === "published" && publishBlockers.length > 0)}
        >
          {product ? "Save product" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
