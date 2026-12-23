"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function FeedbackToastDemos() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button
        type="button"
        variant="default"
        onClick={() => toast.success("Added to your shopping bag.")}
      >
        Success toast
      </Button>
      <Button
        type="button"
        variant="destructive"
        onClick={() => toast.error("Could not update your cart. Please try again.")}
      >
        Error toast
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={() => toast.info("Free shipping applies on orders above ₹999.")}
      >
        Info toast
      </Button>
    </div>
  );
}
