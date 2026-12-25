"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { Logo } from "@/components/layout/logo";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { NavItem } from "@/config/site";

export interface HeaderProps {
  navItems?: NavItem[];
  cartCount?: number;
  wishlistCount?: number;
  onCartClick?: () => void;
}

function formatBadgeCount(count: number): string {
  return count > 9 ? "9+" : String(count);
}

function CountBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) {
    return null;
  }

  return (
    <span className="pointer-events-none absolute top-1 right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] leading-5 font-semibold text-brand-foreground">
      <span aria-hidden="true">{formatBadgeCount(count)}</span>
      <span className="sr-only">
        {count} {label}
      </span>
    </span>
  );
}

export function Header({
  navItems = [],
  cartCount = 0,
  wishlistCount = 0,
  onCartClick,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-4 lg:flex lg:justify-between lg:gap-6 lg:px-6">
        {/* Mobile menu trigger */}
        <div className="flex items-center justify-start lg:hidden">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[85vw] max-w-sm gap-0 overflow-y-auto p-0">
              <SheetHeader className="border-b border-border pr-14">
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription className="sr-only">Site navigation links</SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile navigation" className="flex flex-col px-4 py-2">
                {navItems.map((item) =>
                  item.children && item.children.length > 0 ? (
                    <Accordion key={item.href} type="multiple" className="border-b border-border">
                      <AccordionItem value={item.href} className="border-none">
                        <AccordionTrigger className="py-2 text-base font-medium text-foreground hover:no-underline">
                          {item.label}
                        </AccordionTrigger>
                        <AccordionContent className="pb-2">
                          <div className="flex flex-col gap-1 pl-3">
                            <Link
                              href={item.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-primary hover:bg-accent"
                            >
                              All {item.label}
                            </Link>
                            {item.children.map((child) => (
                              <Link
                                key={child.href}
                                href={child.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className="inline-flex min-h-11 items-center rounded-md px-2 text-sm text-foreground hover:bg-accent"
                              >
                                {child.label}
                              </Link>
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-11 items-center border-b border-border text-base font-medium text-foreground hover:text-primary"
                    >
                      {item.label}
                    </Link>
                  ),
                )}

                <div className="mt-4 flex flex-col gap-1 border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setSearchOpen(true);
                    }}
                    className="inline-flex min-h-11 items-center gap-3 rounded-md px-2 text-left text-sm font-medium text-foreground hover:bg-accent"
                  >
                    <Search className="size-4" aria-hidden="true" />
                    <span>Search</span>
                  </button>
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-11 items-center gap-3 rounded-md px-2 text-sm font-medium text-foreground hover:bg-accent"
                  >
                    <User className="size-4" aria-hidden="true" />
                    <span>Account</span>
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex min-h-11 items-center gap-3 rounded-md px-2 text-sm font-medium text-foreground hover:bg-accent"
                  >
                    <Heart className="size-4" aria-hidden="true" />
                    <span>
                      Wishlist
                      {wishlistCount > 0 ? ` (${formatBadgeCount(wishlistCount)})` : ""}
                    </span>
                  </Link>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        {/* Logo */}
        <div className="flex justify-center lg:justify-start">
          <Logo />
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex lg:items-center lg:justify-center lg:gap-1"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Search"
            onClick={() => setSearchOpen(true)}
            className="hidden lg:inline-flex"
          >
            <Search className="size-5" aria-hidden="true" />
          </Button>

          <Button asChild variant="ghost" size="icon" className="hidden lg:inline-flex">
            <Link href="/account" aria-label="Account">
              <User className="size-5" aria-hidden="true" />
            </Link>
          </Button>

          <Button asChild variant="ghost" size="icon" className="relative hidden lg:inline-flex">
            <Link href="/wishlist" aria-label="Wishlist">
              <Heart className="size-5" aria-hidden="true" />
              <CountBadge count={wishlistCount} label="items in wishlist" />
            </Link>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cart"
            onClick={onCartClick}
            className="relative"
          >
            <ShoppingBag className="size-5" aria-hidden="true" />
            <CountBadge count={cartCount} label="items in cart" />
          </Button>
        </div>
      </div>

      {/* Search dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle>Search Gatistwam</DialogTitle>
            <DialogDescription>Find handmade eco-friendly bags and gift hampers.</DialogDescription>
          </DialogHeader>
          <form
            action="/search"
            method="GET"
            onSubmit={() => setSearchOpen(false)}
            className="flex flex-col gap-3"
          >
            <FormField label="Search products" htmlFor="header-search-input">
              {(controlProps) => (
                <Input
                  {...controlProps}
                  type="search"
                  name="q"
                  placeholder="Search tote bags, jute bags..."
                  autoFocus
                />
              )}
            </FormField>
            <Button type="submit" className="w-full">
              Search
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </header>
  );
}
