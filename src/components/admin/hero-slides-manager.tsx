"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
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
import { HERO_FOCUS_OPTIONS, type AdminHeroSlide } from "@/lib/admin/content";
import {
  deleteHeroSlideAction,
  reorderHeroSlideAction,
  saveHeroSlideAction,
  toggleHeroSlideAction,
} from "@/lib/admin/content-actions";
import { uploadImageDirectToCloudinary } from "@/lib/admin/upload-client";

export interface HeroSlidesManagerProps {
  slides: AdminHeroSlide[];
}

interface SlideDraft {
  eyebrow: string;
  headlineLine1: string;
  headlineLine2: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  imageAlt: string;
  focus: (typeof HERO_FOCUS_OPTIONS)[number];
  sortOrder: string;
  isActive: boolean;
}

const selectClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none";

function emptyDraft(sortOrder: number): SlideDraft {
  return {
    eyebrow: "Gatistwam",
    headlineLine1: "",
    headlineLine2: "",
    text: "",
    ctaLabel: "Shop now",
    ctaHref: "/collections/all",
    desktopImageUrl: "",
    mobileImageUrl: "",
    imageAlt: "",
    focus: "right center",
    sortOrder: String(sortOrder),
    isActive: true,
  };
}

function draftFromSlide(slide: AdminHeroSlide): SlideDraft {
  return {
    eyebrow: slide.eyebrow,
    headlineLine1: slide.headlineLine1,
    headlineLine2: slide.headlineLine2,
    text: slide.text,
    ctaLabel: slide.ctaLabel,
    ctaHref: slide.ctaHref,
    desktopImageUrl: slide.desktopImageUrl ?? "",
    mobileImageUrl: slide.mobileImageUrl ?? "",
    imageAlt: slide.imageAlt,
    focus: slide.focus,
    sortOrder: String(slide.sortOrder),
    isActive: slide.isActive,
  };
}

export function HeroSlidesManager({ slides }: HeroSlidesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminHeroSlide | null>(null);
  const [draft, setDraft] = React.useState<SlideDraft>(() => emptyDraft(slides.length));
  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = React.useState<AdminHeroSlide | null>(null);

  const desktopInputRef = React.useRef<HTMLInputElement>(null);
  const mobileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadState, setUploadState] = React.useState<{
    target: "desktop" | "mobile";
    progress: number | null;
    error: string | null;
    lastFile: File | null;
  } | null>(null);

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyDraft(slides.length));
    setFormError(null);
    setFieldErrors({});
    setUploadState(null);
    setFormOpen(true);
  };

  const openEdit = (slide: AdminHeroSlide) => {
    setEditing(slide);
    setDraft(draftFromSlide(slide));
    setFormError(null);
    setFieldErrors({});
    setUploadState(null);
    setFormOpen(true);
  };

  const runUpload = async (target: "desktop" | "mobile", file: File) => {
    setUploadState({ target, progress: 0, error: null, lastFile: file });
    const uploaded = await uploadImageDirectToCloudinary({
      file,
      folder: "gatistwam/hero",
      onProgress: (progress) =>
        setUploadState((prev) => (prev && prev.target === target ? { ...prev, progress } : prev)),
    });

    if (!uploaded.ok) {
      setUploadState({ target, progress: null, error: uploaded.error, lastFile: file });
      return;
    }

    setDraft((prev) => ({
      ...prev,
      ...(target === "desktop"
        ? { desktopImageUrl: uploaded.result.url }
        : { mobileImageUrl: uploaded.result.url }),
    }));
    setUploadState(null);
    toast.success(`${target === "desktop" ? "Desktop" : "Mobile"} banner uploaded.`);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await saveHeroSlideAction({
        ...(editing ? { id: editing.id } : {}),
        eyebrow: draft.eyebrow,
        headlineLine1: draft.headlineLine1,
        headlineLine2: draft.headlineLine2,
        text: draft.text,
        ctaLabel: draft.ctaLabel,
        ctaHref: draft.ctaHref,
        desktopImageUrl: draft.desktopImageUrl,
        mobileImageUrl: draft.mobileImageUrl,
        imageAlt: draft.imageAlt,
        focus: draft.focus,
        sortOrder: draft.sortOrder === "" ? 0 : Number(draft.sortOrder),
        isActive: draft.isActive,
      });

      if (!result.ok) {
        setFormError(result.error ?? "Could not save slide.");
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      toast.success(result.message ?? "Saved.");
      setFormOpen(false);
      router.refresh();
    });
  };

  const handleToggle = (slide: AdminHeroSlide) => {
    startTransition(async () => {
      const result = await toggleHeroSlideAction(slide.id, !slide.isActive);
      if (!result.ok) {
        toast.error(result.error ?? "Could not update slide.");
        return;
      }
      toast.success(result.message ?? "Updated.");
      router.refresh();
    });
  };

  const handleReorder = (slide: AdminHeroSlide, direction: -1 | 1) => {
    const idx = slides.findIndex((s) => s.id === slide.id);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= slides.length) return;
    const copy = [...slides];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);

    startTransition(async () => {
      const result = await reorderHeroSlideAction(
        slide.id,
        copy.map((s) => s.id),
      );
      if (!result.ok) {
        toast.error(result.error ?? "Could not reorder slides.");
        return;
      }
      toast.success(result.message ?? "Reordered.");
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteHeroSlideAction(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error ?? "Could not delete slide.");
        return;
      }
      toast.success(result.message ?? "Deleted.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {slides.length} {slides.length === 1 ? "slide" : "slides"}
        </p>
        <Button type="button" onClick={openCreate} disabled={isPending}>
          <Plus className="size-4" aria-hidden="true" />
          <span>Add slide</span>
        </Button>
      </div>

      {slides.length === 0 ? (
        <EmptyState
          icon={<ImagePlus className="size-6" />}
          title="No hero slides yet"
          description="Add a slide to show a banner at the top of the home page."
          action={
            <Button type="button" onClick={openCreate}>
              Add slide
            </Button>
          }
        />
      ) : (
        <ul aria-label="Hero slides" className="space-y-3">
          {slides.map((slide, index) => (
            <li
              key={slide.id}
              className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="relative aspect-[16/9] w-24 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                  {slide.desktopImageUrl ? (
                    <Image
                      src={slide.desktopImageUrl}
                      alt={slide.imageAlt || slide.headlineLine1}
                      fill
                      sizes="96px"
                      unoptimized={slide.desktopImageUrl.endsWith(".svg")}
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <ImagePlus className="size-5" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {slide.headlineLine1 || "Untitled slide"}
                    </h2>
                    <Badge variant={slide.isActive ? "eco" : "handmade"}>
                      {slide.isActive ? "Visible" : "Hidden"}
                    </Badge>
                  </div>
                  <p className="break-all font-mono text-xs text-muted-foreground">
                    {slide.ctaLabel} → {slide.ctaHref} · Order {slide.sortOrder}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1 sm:shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Move slide ${index + 1} up`}
                  disabled={isPending || index === 0}
                  onClick={() => handleReorder(slide, -1)}
                >
                  <ArrowUp className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Move slide ${index + 1} down`}
                  disabled={isPending || index === slides.length - 1}
                  onClick={() => handleReorder(slide, 1)}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={slide.isActive ? `Hide slide ${index + 1}` : `Show slide ${index + 1}`}
                  disabled={isPending}
                  onClick={() => handleToggle(slide)}
                >
                  {slide.isActive ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Edit slide ${index + 1}`}
                  disabled={isPending}
                  onClick={() => openEdit(slide)}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Delete slide ${index + 1}`}
                  disabled={isPending}
                  onClick={() => setDeleteTarget(slide)}
                  className="text-destructive hover:border-destructive hover:bg-destructive/5 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader className="pr-10">
            <DialogTitle>{editing ? "Edit hero slide" : "Add hero slide"}</DialogTitle>
            <DialogDescription>
              Use an internal path like <code>/collections/all</code> or <code>/new</code> for the
              button link.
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

            <FormField label="Eyebrow" htmlFor="hero-eyebrow" error={fieldErrors.eyebrow}>
              {(props) => (
                <Input
                  {...props}
                  value={draft.eyebrow}
                  onChange={(e) => setDraft((p) => ({ ...p, eyebrow: e.target.value }))}
                />
              )}
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Headline line 1" htmlFor="hero-line1" error={fieldErrors.headlineLine1}>
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={draft.headlineLine1}
                    onChange={(e) => setDraft((p) => ({ ...p, headlineLine1: e.target.value }))}
                  />
                )}
              </FormField>
              <FormField label="Headline line 2" htmlFor="hero-line2" error={fieldErrors.headlineLine2}>
                {(props) => (
                  <Input
                    {...props}
                    value={draft.headlineLine2}
                    onChange={(e) => setDraft((p) => ({ ...p, headlineLine2: e.target.value }))}
                  />
                )}
              </FormField>
            </div>

            <FormField label="Description" htmlFor="hero-text" error={fieldErrors.text}>
              {(props) => (
                <Textarea
                  {...props}
                  className="min-h-20"
                  value={draft.text}
                  onChange={(e) => setDraft((p) => ({ ...p, text: e.target.value }))}
                />
              )}
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Button label" htmlFor="hero-cta-label" error={fieldErrors.ctaLabel}>
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={draft.ctaLabel}
                    onChange={(e) => setDraft((p) => ({ ...p, ctaLabel: e.target.value }))}
                  />
                )}
              </FormField>
              <FormField
                label="Button link (internal)"
                htmlFor="hero-cta-href"
                hint="Starts with /"
                error={fieldErrors.ctaHref}
              >
                {(props) => (
                  <Input
                    {...props}
                    required
                    value={draft.ctaHref}
                    onChange={(e) => setDraft((p) => ({ ...p, ctaHref: e.target.value }))}
                    placeholder="/collections/all"
                  />
                )}
              </FormField>
            </div>

            {/* Desktop & Mobile banner uploads */}
            {(["desktop", "mobile"] as const).map((target) => {
              const isDesktop = target === "desktop";
              const currentUrl = isDesktop ? draft.desktopImageUrl : draft.mobileImageUrl;
              const inputRef = isDesktop ? desktopInputRef : mobileInputRef;
              const activeUpload = uploadState?.target === target ? uploadState : null;

              return (
                <div key={target} className="space-y-3 rounded-md border border-border bg-background p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {isDesktop ? "Desktop image" : "Mobile image"}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={inputRef}
                        id={`hero-${target}-file`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        aria-label={`Upload ${target} hero image`}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) void runUpload(target, file);
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={activeUpload?.progress !== undefined && activeUpload.progress !== null}
                        onClick={() => inputRef.current?.click()}
                      >
                        <ImagePlus className="size-4" aria-hidden="true" />
                        <span>Upload</span>
                      </Button>
                      {currentUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              ...(isDesktop ? { desktopImageUrl: "" } : { mobileImageUrl: "" }),
                            }))
                          }
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>

                  {currentUrl && (
                    <div className="relative aspect-[16/9] w-40 overflow-hidden rounded-md border border-border bg-muted">
                      <Image
                        src={currentUrl}
                        alt={draft.imageAlt || `${target} preview`}
                        fill
                        sizes="160px"
                        unoptimized={currentUrl.endsWith(".svg")}
                        className="object-cover"
                      />
                    </div>
                  )}

                  {activeUpload?.progress !== undefined && activeUpload.progress !== null && (
                    <p className="text-xs text-muted-foreground">Uploading {activeUpload.progress}%…</p>
                  )}

                  {activeUpload?.error && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2">
                      <p role="alert" className="text-xs font-medium text-destructive">
                        {activeUpload.error}
                      </p>
                      {activeUpload.lastFile && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void runUpload(target, activeUpload.lastFile!)}
                        >
                          <RotateCcw className="size-4" aria-hidden="true" />
                          <span>Retry</span>
                        </Button>
                      )}
                    </div>
                  )}

                  <FormField
                    label={`Or paste ${target} Cloudinary URL`}
                    htmlFor={`hero-${target}-url`}
                    error={fieldErrors[isDesktop ? "desktopImageUrl" : "mobileImageUrl"]}
                  >
                    {(props) => (
                      <Input
                        {...props}
                        type="url"
                        value={currentUrl}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            ...(isDesktop
                              ? { desktopImageUrl: e.target.value }
                              : { mobileImageUrl: e.target.value }),
                          }))
                        }
                        placeholder="https://res.cloudinary.com/..."
                      />
                    )}
                  </FormField>
                </div>
              );
            })}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Image alt text" htmlFor="hero-alt" error={fieldErrors.imageAlt}>
                {(props) => (
                  <Input
                    {...props}
                    value={draft.imageAlt}
                    onChange={(e) => setDraft((p) => ({ ...p, imageAlt: e.target.value }))}
                  />
                )}
              </FormField>
              <div className="space-y-1.5">
                <Label htmlFor="hero-focus">Image focus</Label>
                <select
                  id="hero-focus"
                  value={draft.focus}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      focus: e.target.value as (typeof HERO_FOCUS_OPTIONS)[number],
                    }))
                  }
                  className={selectClassName}
                >
                  {HERO_FOCUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Checkbox
                id="hero-active"
                checked={draft.isActive}
                onCheckedChange={(checked) => setDraft((p) => ({ ...p, isActive: checked === true }))}
              />
              <Label htmlFor="hero-active" className="cursor-pointer">
                Visible on home page
              </Label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                {editing ? "Save slide" : "Create slide"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>Delete hero slide?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget?.headlineLine1 || "this slide"}</strong>? Uploaded files remain
              in Cloudinary.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" loading={isPending} onClick={handleConfirmDelete}>
              Delete slide
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
