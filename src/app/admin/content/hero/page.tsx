import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminSessionRefresh } from "@/components/admin/admin-session-refresh";
import { HeroSlidesManager } from "@/components/admin/hero-slides-manager";
import { listAdminHeroSlides, type AdminContentDbClient } from "@/lib/admin/content";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseServerClient } from "@/lib/auth/supabase-server";

export const metadata: Metadata = {
  title: "Hero slides",
  robots: { index: false, follow: false },
};

export default async function AdminHeroSlidesPage() {
  await requireAdmin({ next: "/admin/content/hero" });
  const supabase = (await createSupabaseServerClient()) as unknown as AdminContentDbClient;
  const slides = await listAdminHeroSlides(supabase);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <AdminSessionRefresh />
      <div className="space-y-2 border-b border-border pb-5">
        <Link
          href="/admin"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:text-brand hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to dashboard</span>
        </Link>
        <h1 className="font-heading text-3xl font-bold text-primary">Hero slides</h1>
        <p className="text-sm text-muted-foreground">
          Upload desktop and mobile banners, set focal points, reorder, and show or hide slides.
        </p>
      </div>
      <HeroSlidesManager slides={slides} />
    </div>
  );
}
