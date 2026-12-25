"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addProductImageAction,
  removeProductImageAction,
  reorderProductImagesAction,
  updateProductImageAltAction,
} from "@/lib/admin/media-actions";
import type { AdminProductImage } from "@/lib/admin/products";
import { uploadImageDirectToCloudinary } from "@/lib/admin/upload-client";

export interface ProductImagesManagerProps {
  productId: string;
  productSlug: string;
  productName: string;
  initialImages: AdminProductImage[];
}

interface UploadQueueItem {
  localId: string;
  file: File;
  progress: number;
  status: "uploading" | "error";
  error?: string;
}

export function ProductImagesManager({
  productId,
  productSlug,
  productName,
  initialImages,
}: ProductImagesManagerProps) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const uploadCounterRef = React.useRef(0);
  const [isPending, startTransition] = React.useTransition();

  const [images, setImages] = React.useState<AdminProductImage[]>(initialImages);
  const [altDrafts, setAltDrafts] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(initialImages.map((img) => [img.id, img.alt])),
  );
  const [queue, setQueue] = React.useState<UploadQueueItem[]>([]);
  const [removeTarget, setRemoveTarget] = React.useState<AdminProductImage | null>(null);

  const runUpload = async (item: UploadQueueItem) => {
    setQueue((prev) =>
      prev.map((q) =>
        q.localId === item.localId
          ? { ...q, status: "uploading", progress: 0, error: undefined }
          : q,
      ),
    );

    const uploaded = await uploadImageDirectToCloudinary({
      file: item.file,
      folder: "gatistwam/products",
      onProgress: (percent) => {
        setQueue((prev) =>
          prev.map((q) => (q.localId === item.localId ? { ...q, progress: percent } : q)),
        );
      },
    });

    if (!uploaded.ok) {
      setQueue((prev) =>
        prev.map((q) =>
          q.localId === item.localId ? { ...q, status: "error", error: uploaded.error } : q,
        ),
      );
      return;
    }

    const saved = await addProductImageAction({
      productId,
      productSlug,
      publicId: uploaded.result.publicId,
      url: uploaded.result.url,
      alt: productName,
      format: uploaded.result.format,
      bytes: uploaded.result.bytes,
    });

    if (!saved.ok) {
      setQueue((prev) =>
        prev.map((q) =>
          q.localId === item.localId ? { ...q, status: "error", error: saved.error } : q,
        ),
      );
      return;
    }

    setImages((prev) => [...prev, saved.image]);
    setAltDrafts((prev) => ({ ...prev, [saved.image.id]: saved.image.alt }));
    setQueue((prev) => prev.filter((q) => q.localId !== item.localId));
    toast.success("Photo uploaded.");
    router.refresh();
  };

  const handleFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) return;

    const newItems: UploadQueueItem[] = selected.map((file) => ({
      localId: `upload-${uploadCounterRef.current++}`,
      file,
      progress: 0,
      status: "uploading",
    }));

    setQueue((prev) => [...prev, ...newItems]);
    for (const item of newItems) {
      void runUpload(item);
    }
  };

  const persistOrder = (nextImages: AdminProductImage[]) => {
    const previous = images;
    setImages(nextImages);

    startTransition(async () => {
      const result = await reorderProductImagesAction({
        productId,
        productSlug,
        orderedImageIds: nextImages.map((img) => img.id),
      });
      if (!result.ok) {
        setImages(previous);
        toast.error(result.error);
        return;
      }
      toast.success("Photo order updated.");
      router.refresh();
    });
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    persistOrder(copy);
  };

  const setAsMain = (index: number) => {
    if (index <= 0 || index >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.unshift(moved);
    persistOrder(copy);
  };

  const handleSaveAlt = (imageId: string) => {
    const nextAlt = altDrafts[imageId] ?? "";
    startTransition(async () => {
      const result = await updateProductImageAltAction({
        productId,
        productSlug,
        imageId,
        alt: nextAlt,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setImages((prev) =>
        prev.map((img) => (img.id === imageId ? { ...img, alt: nextAlt.trim() } : img)),
      );
      toast.success("Alt text saved.");
      router.refresh();
    });
  };

  const handleConfirmRemove = () => {
    if (!removeTarget) return;
    const target = removeTarget;
    startTransition(async () => {
      const result = await removeProductImageAction({
        productId,
        productSlug,
        imageId: target.id,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setImages((prev) => prev.filter((img) => img.id !== target.id));
      setRemoveTarget(null);
      toast.success("Photo unlinked from product.");
      router.refresh();
    });
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-heading text-lg font-semibold text-primary">Product photos</h2>
          <p className="text-xs text-muted-foreground">
            Upload JPG, PNG, or WebP images (max 10 MB each). The first photo is the main image.
            Removing a photo only unlinks it from this product — files stay in Cloudinary.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            id="product-photo-upload"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFilesSelected}
            className="sr-only"
            aria-label="Upload product photos"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isPending}
          >
            <ImagePlus className="size-4" aria-hidden="true" />
            <span>Upload photos</span>
          </Button>
        </div>
      </div>

      {/* Upload queue with progress & retry */}
      {queue.length > 0 && (
        <ul aria-label="Upload queue" className="space-y-2">
          {queue.map((item) => (
            <li
              key={item.localId}
              className="flex flex-col gap-2 rounded-md border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-sm font-medium text-foreground">{item.file.name}</p>
                {item.status === "uploading" ? (
                  <div className="space-y-1">
                    <div
                      role="progressbar"
                      aria-valuenow={item.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Uploading ${item.file.name}`}
                      className="h-2 w-full overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full bg-brand transition-all"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">{item.progress}%</p>
                  </div>
                ) : (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {item.error}
                  </p>
                )}
              </div>

              {item.status === "error" && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void runUpload(item)}
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    <span>Retry</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setQueue((prev) => prev.filter((q) => q.localId !== item.localId))
                    }
                  >
                    Dismiss
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Existing images */}
      {images.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
          No photos yet. Upload your first photo above.
        </p>
      ) : (
        <ul aria-label="Uploaded product photos" className="space-y-3">
          {images.map((image, index) => (
            <li
              key={image.id}
              className="flex flex-col gap-4 rounded-md border border-border bg-background p-3 sm:flex-row sm:items-start"
            >
              <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                <Image
                  src={image.url}
                  alt={image.alt || productName}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {index === 0 ? (
                    <Badge variant="eco">Main image</Badge>
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">
                      Photo {index + 1}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="min-w-0 flex-1 space-y-1">
                    <Label htmlFor={`alt-${image.id}`} className="text-xs">
                      Alt text
                    </Label>
                    <Input
                      id={`alt-${image.id}`}
                      value={altDrafts[image.id] ?? ""}
                      onChange={(event) =>
                        setAltDrafts((prev) => ({ ...prev, [image.id]: event.target.value }))
                      }
                      placeholder={`Describe ${productName}`}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleSaveAlt(image.id)}
                    className="h-11 shrink-0"
                  >
                    Save alt
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {index > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() => setAsMain(index)}
                    >
                      <Star className="size-4" aria-hidden="true" />
                      <span>Set main</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Move photo ${index + 1} up`}
                    disabled={isPending || index === 0}
                    onClick={() => moveImage(index, -1)}
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Move photo ${index + 1} down`}
                    disabled={isPending || index === images.length - 1}
                    onClick={() => moveImage(index, 1)}
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Remove photo ${index + 1}`}
                    disabled={isPending}
                    onClick={() => setRemoveTarget(image)}
                    className="text-destructive hover:border-destructive hover:bg-destructive/5 hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={removeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>Remove photo from product?</DialogTitle>
            <DialogDescription>
              This only unlinks the photo from <strong>{productName}</strong> in the database. The
              file will remain in your Cloudinary library.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRemoveTarget(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={isPending}
              onClick={handleConfirmRemove}
            >
              Remove photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
