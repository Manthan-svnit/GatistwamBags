"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";
import {
  announcementFormSchema,
  heroSlideFormSchema,
  reviewFormSchema,
  reviewStatusSchema,
  SITE_SETTING_KEYS,
  siteSettingsFormSchema,
  type AdminContentDbClient,
  type AnnouncementFormInput,
  type HeroSlideFormInput,
  type ReviewFormInput,
  type ReviewStatus,
} from "./content";
import { parseRupeesToPaise } from "./products";

export interface ContentActionResult {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

function zodFieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

// --- Hero slides ---

export async function saveHeroSlideAction(input: HeroSlideFormInput): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/hero" });

  const parsed = heroSlideFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the slide details.",
      fieldErrors: zodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const payload = {
    eyebrow: parsed.data.eyebrow || null,
    headline_line1: parsed.data.headlineLine1,
    headline_line2: parsed.data.headlineLine2 || null,
    text: parsed.data.text || null,
    cta_label: parsed.data.ctaLabel,
    cta_href: parsed.data.ctaHref,
    desktop_image_url: parsed.data.desktopImageUrl,
    mobile_image_url: parsed.data.mobileImageUrl,
    image_alt: parsed.data.imageAlt || null,
    focus: parsed.data.focus,
    sort_order: parsed.data.sortOrder,
    is_active: parsed.data.isActive,
  };

  const result = parsed.data.id
    ? await supabase.from("hero_slides").update(payload).eq("id", parsed.data.id)
    : await supabase.from("hero_slides").insert(payload);

  if (result.error) {
    return { ok: false, error: `Could not save hero slide: ${result.error.message}` };
  }

  revalidatePath("/");
  revalidatePath("/admin/content/hero");
  return { ok: true, message: parsed.data.id ? "Hero slide updated." : "Hero slide created." };
}

export async function toggleHeroSlideAction(id: string, isActive: boolean): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/hero" });
  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const { error } = await supabase.from("hero_slides").update({ is_active: isActive }).eq("id", id);
  if (error) return { ok: false, error: `Could not update slide: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/admin/content/hero");
  return { ok: true, message: isActive ? "Slide shown on storefront." : "Slide hidden." };
}

export async function reorderHeroSlideAction(
  id: string,
  orderedIds: string[],
): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/hero" });
  const index = orderedIds.indexOf(id);
  if (index === -1) return { ok: false, error: "Slide not found." };

  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  for (let i = 0; i < orderedIds.length; i += 1) {
    const { error } = await supabase
      .from("hero_slides")
      .update({ sort_order: i })
      .eq("id", orderedIds[i]);
    if (error) return { ok: false, error: `Could not reorder slides: ${error.message}` };
  }

  revalidatePath("/");
  revalidatePath("/admin/content/hero");
  return { ok: true, message: "Slide order updated." };
}

export async function deleteHeroSlideAction(id: string): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/hero" });
  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const { error } = await supabase.from("hero_slides").delete().eq("id", id);
  if (error) return { ok: false, error: `Could not delete slide: ${error.message}` };
  revalidatePath("/");
  revalidatePath("/admin/content/hero");
  return { ok: true, message: "Hero slide deleted." };
}

// --- Announcements ---

export async function saveAnnouncementAction(
  input: AnnouncementFormInput,
): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/announcements" });

  const parsed = announcementFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the announcement text.",
      fieldErrors: zodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const payload = {
    message: parsed.data.message,
    sort_order: parsed.data.sortOrder,
    is_active: parsed.data.isActive,
  };

  const result = parsed.data.id
    ? await supabase.from("announcements").update(payload).eq("id", parsed.data.id)
    : await supabase.from("announcements").insert(payload);

  if (result.error) {
    return { ok: false, error: `Could not save announcement: ${result.error.message}` };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/content/announcements");
  return {
    ok: true,
    message: parsed.data.id ? "Announcement updated." : "Announcement created.",
  };
}

export async function toggleAnnouncementAction(
  id: string,
  isActive: boolean,
): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/announcements" });
  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const { error } = await supabase
    .from("announcements")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) return { ok: false, error: `Could not update announcement: ${error.message}` };
  revalidatePath("/", "layout");
  revalidatePath("/admin/content/announcements");
  return { ok: true, message: isActive ? "Announcement shown." : "Announcement hidden." };
}

export async function reorderAnnouncementAction(
  orderedIds: string[],
): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/announcements" });
  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  for (let i = 0; i < orderedIds.length; i += 1) {
    const { error } = await supabase
      .from("announcements")
      .update({ sort_order: i })
      .eq("id", orderedIds[i]);
    if (error) return { ok: false, error: `Could not reorder announcements: ${error.message}` };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/content/announcements");
  return { ok: true, message: "Announcement order updated." };
}

export async function deleteAnnouncementAction(id: string): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/announcements" });
  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) return { ok: false, error: `Could not delete announcement: ${error.message}` };
  revalidatePath("/", "layout");
  revalidatePath("/admin/content/announcements");
  return { ok: true, message: "Announcement deleted." };
}

// --- Site settings ---

export async function saveSiteSettingsAction(
  input: Record<string, string>,
): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/content/settings" });

  const parsed = siteSettingsFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the settings values.",
      fieldErrors: zodFieldErrors(parsed.error.issues),
    };
  }

  const shippingParsed = parseRupeesToPaise(parsed.data.shipping_fee_rupees);
  if (!shippingParsed.ok) {
    return {
      ok: false,
      error: shippingParsed.error,
      fieldErrors: { shipping_fee_rupees: shippingParsed.error },
    };
  }

  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const rows = SITE_SETTING_KEYS.map((key) => ({
    key,
    value: key === "shipping_fee_paise" ? shippingParsed.value : parsed.data[key],
  }));

  const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) {
    return { ok: false, error: `Could not save settings: ${error.message}` };
  }

  revalidatePath("/", "layout");
  revalidatePath("/contact");
  revalidatePath("/checkout");
  revalidatePath("/admin/content/settings");
  return { ok: true, message: "Site settings saved." };
}

// --- Reviews ---

export async function createReviewAction(input: ReviewFormInput): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/reviews" });

  const parsed = reviewFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the review details.",
      fieldErrors: zodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const { error } = await supabase.from("reviews").insert({
    product_id: parsed.data.productId,
    author: parsed.data.author,
    rating: parsed.data.rating,
    title: parsed.data.title || null,
    body: parsed.data.body || null,
    verified: parsed.data.verified,
    status: parsed.data.status,
  });

  if (error) {
    return { ok: false, error: `Could not save review: ${error.message}` };
  }

  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath("/admin/reviews");
  return { ok: true, message: "Review added." };
}

export async function updateReviewStatusAction(
  id: string,
  status: ReviewStatus,
): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/reviews" });

  const parsedStatus = reviewStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { ok: false, error: "Invalid review status." };
  }

  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const { error } = await supabase
    .from("reviews")
    .update({ status: parsedStatus.data })
    .eq("id", id);

  if (error) {
    return { ok: false, error: `Could not update review: ${error.message}` };
  }

  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath("/admin/reviews");
  return {
    ok: true,
    message:
      parsedStatus.data === "approved"
        ? "Review approved."
        : parsedStatus.data === "hidden"
          ? "Review hidden."
          : "Review moved to pending.",
  };
}

export async function deleteReviewAction(id: string): Promise<ContentActionResult> {
  await requireAdmin({ next: "/admin/reviews" });
  const supabase = (await createSupabaseRouteClient()) as unknown as AdminContentDbClient;
  const { error } = await supabase.from("reviews").delete().eq("id", id);
  if (error) {
    return { ok: false, error: `Could not delete review: ${error.message}` };
  }
  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath("/admin/reviews");
  return { ok: true, message: "Review deleted." };
}
