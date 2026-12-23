"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function OverlayDemos() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-3">
        <Dialog>
          <DialogTrigger asChild>
            <Button type="button" variant="outline">
              Open Dialog
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader className="pr-10">
              <DialogTitle>Handcrafted to order</DialogTitle>
              <DialogDescription>
                Every Gatistwam bag is stitched in small batches using eco-friendly fabrics.
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-foreground">
              Press Escape or click the 44px close button to dismiss. Focus stays trapped inside the
              dialog while it is open.
            </p>
            <DialogFooter showCloseButton />
          </DialogContent>
        </Dialog>

        <Sheet>
          <SheetTrigger asChild>
            <Button type="button" variant="outline">
              Open Sheet (right)
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader className="border-b border-border pr-14">
              <SheetTitle>Cart drawer preview</SheetTitle>
              <SheetDescription>Preview of a right-hand overlay drawer.</SheetDescription>
            </SheetHeader>
            <div className="flex-1 p-4 text-sm text-muted-foreground">
              Line items, quantity steppers, and checkout actions will appear here in Phase 2.
            </div>
            <SheetFooter className="border-t border-border">
              <Button type="button" variant="buy" className="w-full">
                Proceed to checkout
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      <div className="max-w-xl rounded-md border border-border bg-card px-4">
        <Accordion type="single" collapsible>
          <AccordionItem value="materials">
            <AccordionTrigger>What materials are used?</AccordionTrigger>
            <AccordionContent>
              We work with natural jute, sturdy cotton canvas, and low-impact dyes sourced from
              Indian partners.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="care">
            <AccordionTrigger>How do I care for my bag?</AccordionTrigger>
            <AccordionContent>
              Spot clean gently with mild soap and cold water. Air dry in shade to preserve the
              fabric colour.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="shipping">
            <AccordionTrigger>When will my order ship?</AccordionTrigger>
            <AccordionContent>
              Ready-to-ship bags dispatch within 2–3 working days with tracking details sent by
              email.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  );
}
