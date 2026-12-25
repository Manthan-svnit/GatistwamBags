"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Folder,
  ImagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { slugifyCategoryName, type AdminCategory } from "@/lib/admin/categories";
import {
  createCategoryAction,
  deleteCategoryAction,
  reorderCategoryAction,
  toggleCategoryVisibilityAction,
  updateCategoryAction,
} from "@/lib/admin/category-actions";
import { uploadImageDirectToCloudinary } from "@/lib/admin/upload-client";

export interface CategoriesManagerProps {
  categories: AdminCategory[];
}

interface FormDraft {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: string;
  isActive: boolean;
}

function emptyDraft(nextSortOrder: number): FormDraft {
  return {
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    sortOrder: String(nextSortOrder),
    isActive: true,
  };
}

function draftFromCategory(category: AdminCategory): FormDraft {
  return {
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.imageUrl ?? "",
    sortOrder: String(category.sortOrder),
    isActive: category.isActive,
  };
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminCategory | null>(null);
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [draft, setDraft] = React.useState<FormDraft>(() => emptyDraft(categories.length));
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = React.useState<AdminCategory | null>(null);
  const categoryFileInputRef = React.useRef<HTMLInputElement>(null);
  const [catUploadProgress, setCatUploadProgress] = React.useState<number | null>(null);
  const [catUploadError, setCatUploadError] = React.useState<string | null>(null);
  const [catLastFile, setCatLastFile] = React.useState<File | null>(null);
  const [showPasteUrl, setShowPasteUrl] = React.useState(false);

  const runCategoryUpload = async (file: File) => {
    setCatLastFile(file);
    setCatUploadError(null);
    setCatUploadProgress(0);

    const uploaded = await uploadImageDirectToCloudinary({
      file,
      folder: "gatistwam/categories",
      onProgress: (percent) => setCatUploadProgress(percent),
    });

    if (!uploaded.ok) {
      setCatUploadProgress(null);
      setCatUploadError(uploaded.error);
      return;
    }

    setDraft((prev) => ({ ...prev, imageUrl: uploaded.result.url }));
    setCatUploadProgress(null);
    setCatLastFile(null);
    toast.success("Category image uploaded.");
  };

  const slugChanged = Boolean(editing && draft.slug.trim() !== "" && draft.slug.trim() !== editing.slug);

  const openCreateDialog = () => {
    setEditing(null);
    setSlugTouched(false);
    setDraft(emptyDraft(categories.length));
    setFieldErrors({});
    setFormError(null);
    setCatUploadError(null);
    setCatUploadProgress(null);
    setCatLastFile(null);
    setShowPasteUrl(false);
    setFormOpen(true);
  };

  const openEditDialog = (category: AdminCategory) => {
    setEditing(category);
    setSlugTouched(true);
    setDraft(draftFromCategory(category));
    setFieldErrors({});
    setFormError(null);
    setCatUploadError(null);
    setCatUploadProgress(null);
    setCatLastFile(null);
    setShowPasteUrl(false);
    setFormOpen(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = {
      name: draft.name,
      slug: draft.slug,
      description: draft.description,
      imageUrl: draft.imageUrl,
      sortOrder: draft.sortOrder === "" ? 0 : Number(draft.sortOrder),
      isActive: draft.isActive,
    };

    startTransition(async () => {
      const result = editing
        ? await updateCategoryAction(editing.id, editing.slug, payload)
        : await createCategoryAction(payload);

      if (!result.ok) {
        setFormError(result.error);
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      toast.success(result.message);
      setFormOpen(false);
      router.refresh();
    });
  };

  const handleToggleVisibility = (category: AdminCategory) => {
    startTransition(async () => {
      const result = await toggleCategoryVisibilityAction(
        category.id,
        !category.isActive,
        category.slug,
      );
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      router.refresh();
    });
  };

  const handleReorder = (category: AdminCategory, direction: "up" | "down") => {
    startTransition(async () => {
      const result = await reorderCategoryAction(category.id, direction);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteCategoryAction(deleteTarget.id, deleteTarget.slug);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {categories.length} {categories.length === 1 ? "category" : "categories"}
        </p>
        <Button type="button" onClick={openCreateDialog} disabled={isPending}>
          <Plus className="size-4" aria-hidden="true" />
          <span>Add category</span>
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={<Folder className="size-6" />}
          title="No categories yet"
          description="Add your first category to organise products on the storefront."
          action={
            <Button type="button" onClick={openCreateDialog}>
              Add category
            </Button>
          }
        />
      ) : (
        <ul aria-label="Categories" className="space-y-3">
          {categories.map((category, index) => (
            <li
              key={category.id}
              className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                  {category.imageUrl ? (
                    <Image
                      src={category.imageUrl}
                      alt={category.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <Folder className="size-5" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {category.name}
                    </h2>
                    <Badge variant={category.isActive ? "eco" : "handmade"}>
                      {category.isActive ? "Visible" : "Hidden"}
                    </Badge>
                    <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                      {category.productCount}{" "}
                      {category.productCount === 1 ? "product" : "products"}
                    </span>
                  </div>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    /collections/{category.slug} · Order {category.sortOrder}
                  </p>
                  {category.description && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {category.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1 sm:shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Move ${category.name} up`}
                  disabled={isPending || index === 0}
                  onClick={() => handleReorder(category, "up")}
                >
                  <ArrowUp className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Move ${category.name} down`}
                  disabled={isPending || index === categories.length - 1}
                  onClick={() => handleReorder(category, "down")}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={category.isActive ? `Hide ${category.name}` : `Show ${category.name}`}
                  disabled={isPending}
                  onClick={() => handleToggleVisibility(category)}
                >
                  {category.isActive ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Edit ${category.name}`}
                  disabled={isPending}
                  onClick={() => openEditDialog(category)}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Delete ${category.name}`}
                  disabled={isPending}
                  onClick={() => setDeleteTarget(category)}
                  className="text-destructive hover:border-destructive hover:bg-destructive/5 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader className="pr-10">
            <DialogTitle>{editing ? "Edit category" : "Add category"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update category details. Image upload will be added in a future step."
                : "Create a new category for your storefront."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
              >
                {formError}
              </div>
            )}

            <FormField label="Name" htmlFor="category-name" error={fieldErrors.name}>
              {(controlProps) => (
                <Input
                  {...controlProps}
                  value={draft.name}
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      name: nextName,
                      ...(!editing && !slugTouched
                        ? { slug: slugifyCategoryName(nextName) }
                        : {}),
                    }));
                  }}
                  placeholder="Velvet Bags"
                  required
                />
              )}
            </FormField>

            <div className="space-y-2">
              <FormField
                label="Slug"
                htmlFor="category-slug"
                hint="Lowercase letters, numbers, and hyphens only."
                error={fieldErrors.slug}
              >
                {(controlProps) => (
                  <Input
                    {...controlProps}
                    value={draft.slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      setDraft((prev) => ({ ...prev, slug: event.target.value }));
                    }}
                    placeholder="velvet-bags"
                    required
                  />
                )}
              </FormField>

              {slugChanged && editing && (
                <div
                  role="alert"
                  className="rounded-md border border-warning bg-secondary px-3 py-2 text-xs font-medium text-foreground"
                >
                  Warning: changing this slug will break existing links and search results pointing
                  to <code>/collections/{editing.slug}</code>.
                </div>
              )}
            </div>

            <FormField
              label="Description"
              htmlFor="category-description"
              error={fieldErrors.description}
            >
              {(controlProps) => (
                <Textarea
                  {...controlProps}
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, description: event.target.value }))
                  }
                  placeholder="Short description shown on the collection page."
                />
              )}
            </FormField>

            <div className="space-y-3 rounded-md border border-border bg-background p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">Category image</span>
                <div className="flex items-center gap-2">
                  <input
                    ref={categoryFileInputRef}
                    id="category-image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void runCategoryUpload(file);
                    }}
                    className="sr-only"
                    aria-label="Upload category image"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={catUploadProgress !== null}
                    onClick={() => categoryFileInputRef.current?.click()}
                  >
                    <ImagePlus className="size-4" aria-hidden="true" />
                    <span>Upload image</span>
                  </Button>
                  {draft.imageUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDraft((prev) => ({ ...prev, imageUrl: "" }))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">JPG, PNG, or WebP, max 10 MB.</p>

              {draft.imageUrl && (
                <div className="relative size-20 overflow-hidden rounded-md border border-border bg-muted">
                  <Image
                    src={draft.imageUrl}
                    alt={draft.name || "Category preview"}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
              )}

              {catUploadProgress !== null && (
                <div className="space-y-1">
                  <div
                    role="progressbar"
                    aria-valuenow={catUploadProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Uploading category image"
                    className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full bg-brand transition-all"
                      style={{ width: `${catUploadProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{catUploadProgress}%</p>
                </div>
              )}

              {catUploadError && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2">
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {catUploadError}
                  </p>
                  {catLastFile && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void runCategoryUpload(catLastFile)}
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      <span>Retry</span>
                    </Button>
                  )}
                </div>
              )}

              <button
                type="button"
                aria-expanded={showPasteUrl}
                onClick={() => setShowPasteUrl((prev) => !prev)}
                className="text-xs font-medium text-primary underline-offset-4 hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {showPasteUrl ? "Hide paste URL field" : "Or paste a Cloudinary link"}
              </button>

              {showPasteUrl && (
                <FormField
                  label="Cloudinary image URL"
                  htmlFor="category-image-url"
                  hint="Fallback: https://res.cloudinary.com/.../image/upload/..."
                  error={fieldErrors.imageUrl}
                >
                  {(controlProps) => (
                    <Input
                      {...controlProps}
                      type="url"
                      value={draft.imageUrl}
                      onChange={(event) =>
                        setDraft((prev) => ({ ...prev, imageUrl: event.target.value }))
                      }
                      placeholder="https://res.cloudinary.com/..."
                    />
                  )}
                </FormField>
              )}
            </div>

            <FormField label="Sort order" htmlFor="category-sort-order" error={fieldErrors.sortOrder}>
              {(controlProps) => (
                <Input
                  {...controlProps}
                  type="number"
                  min={0}
                  step={1}
                  value={draft.sortOrder}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, sortOrder: event.target.value }))
                  }
                />
              )}
            </FormField>

            <div className="flex items-center gap-3 pt-1">
              <Checkbox
                id="category-active"
                checked={draft.isActive}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, isActive: checked === true }))
                }
              />
              <Label htmlFor="category-active" className="cursor-pointer">
                Visible on storefront
              </Label>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                {editing ? "Save changes" : "Create category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>Delete category?</DialogTitle>
            <DialogDescription>
              {deleteTarget && deleteTarget.productCount > 0 ? (
                <>
                  <strong>{deleteTarget.name}</strong> has {deleteTarget.productCount}{" "}
                  {deleteTarget.productCount === 1 ? "product" : "products"} assigned (including
                  draft or archived items). Reassign or remove those products before deleting this
                  category.
                </>
              ) : (
                <>
                  Are you sure you want to permanently delete{" "}
                  <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending || !deleteTarget || deleteTarget.productCount > 0}
              loading={isPending}
              onClick={handleConfirmDelete}
            >
              Delete category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
