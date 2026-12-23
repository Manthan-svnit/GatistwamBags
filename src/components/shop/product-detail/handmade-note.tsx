import { Hand } from "lucide-react";
import { handmadeNote } from "@/config/product-page";

export function HandmadeNote() {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-card-border bg-brand-soft/40 p-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Hand className="size-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h2 className="font-heading text-sm font-semibold text-primary">{handmadeNote.title}</h2>
        <p className="text-sm leading-relaxed text-foreground">{handmadeNote.text}</p>
      </div>
    </div>
  );
}
