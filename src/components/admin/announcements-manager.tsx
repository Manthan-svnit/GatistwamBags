"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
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
import type { AdminAnnouncement } from "@/lib/admin/content";
import {
  deleteAnnouncementAction,
  reorderAnnouncementAction,
  saveAnnouncementAction,
  toggleAnnouncementAction,
} from "@/lib/admin/content-actions";

export interface AnnouncementsManagerProps {
  announcements: AdminAnnouncement[];
}

export function AnnouncementsManager({ announcements }: AnnouncementsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminAnnouncement | null>(null);
  const [message, setMessage] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminAnnouncement | null>(null);

  const openCreate = () => {
    setEditing(null);
    setMessage("");
    setIsActive(true);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (item: AdminAnnouncement) => {
    setEditing(item);
    setMessage(item.message);
    setIsActive(item.isActive);
    setError(null);
    setFormOpen(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await saveAnnouncementAction({
        ...(editing ? { id: editing.id } : {}),
        message,
        sortOrder: editing ? editing.sortOrder : announcements.length,
        isActive,
      });
      if (!result.ok) {
        setError(result.error ?? "Could not save announcement.");
        return;
      }
      toast.success(result.message ?? "Saved.");
      setFormOpen(false);
      router.refresh();
    });
  };

  const handleToggle = (item: AdminAnnouncement) => {
    startTransition(async () => {
      const result = await toggleAnnouncementAction(item.id, !item.isActive);
      if (!result.ok) {
        toast.error(result.error ?? "Could not update announcement.");
        return;
      }
      toast.success(result.message ?? "Updated.");
      router.refresh();
    });
  };

  const handleReorder = (item: AdminAnnouncement, direction: -1 | 1) => {
    const idx = announcements.findIndex((a) => a.id === item.id);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= announcements.length) return;
    const copy = [...announcements];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);

    startTransition(async () => {
      const result = await reorderAnnouncementAction(copy.map((a) => a.id));
      if (!result.ok) {
        toast.error(result.error ?? "Could not reorder announcements.");
        return;
      }
      toast.success(result.message ?? "Reordered.");
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteAnnouncementAction(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error ?? "Could not delete announcement.");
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
          {announcements.length} {announcements.length === 1 ? "announcement" : "announcements"}
        </p>
        <Button type="button" onClick={openCreate} disabled={isPending}>
          <Plus className="size-4" aria-hidden="true" />
          <span>Add announcement</span>
        </Button>
      </div>

      {announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="size-6" />}
          title="No announcements yet"
          description="When there are no active announcements, the top bar is hidden automatically."
          action={
            <Button type="button" onClick={openCreate}>
              Add announcement
            </Button>
          }
        />
      ) : (
        <ul aria-label="Announcements" className="space-y-3">
          {announcements.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <p className="break-words text-sm font-medium text-foreground">{item.message}</p>
                <Badge variant={item.isActive ? "eco" : "handmade"}>
                  {item.isActive ? "Visible" : "Hidden"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-1 sm:shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Move announcement ${index + 1} up`}
                  disabled={isPending || index === 0}
                  onClick={() => handleReorder(item, -1)}
                >
                  <ArrowUp className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Move announcement ${index + 1} down`}
                  disabled={isPending || index === announcements.length - 1}
                  onClick={() => handleReorder(item, 1)}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={item.isActive ? `Hide announcement ${index + 1}` : `Show announcement ${index + 1}`}
                  disabled={isPending}
                  onClick={() => handleToggle(item)}
                >
                  {item.isActive ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Edit announcement ${index + 1}`}
                  disabled={isPending}
                  onClick={() => openEdit(item)}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Delete announcement ${index + 1}`}
                  disabled={isPending}
                  onClick={() => setDeleteTarget(item)}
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>{editing ? "Edit announcement" : "Add announcement"}</DialogTitle>
            <DialogDescription>Keep announcements short so they fit nicely on mobile.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            <FormField label="Message" htmlFor="ann-message">
              {(props) => (
                <Input
                  {...props}
                  required
                  maxLength={140}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Free shipping on orders above ₹999"
                />
              )}
            </FormField>
            <div className="flex items-center gap-3">
              <Checkbox
                id="ann-active"
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(checked === true)}
              />
              <Label htmlFor="ann-active" className="cursor-pointer">
                Visible in announcement bar
              </Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                {editing ? "Save" : "Add"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>Delete announcement?</DialogTitle>
            <DialogDescription>
              Remove <strong>{deleteTarget?.message}</strong> from the storefront?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" loading={isPending} onClick={handleConfirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
