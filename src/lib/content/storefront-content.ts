import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { heroSlides as sampleHeroSlides, type HeroSlide } from "@/config/home";
import {
  announcements as sampleAnnouncements,
  siteConfig,
  socialLinks as sampleSocialLinks,
  type SocialLink,
} from "@/config/site";
import { getServerEnv, readCatalogSource } from "@/lib/server-env";

export const HERO_DESKTOP_PLACEHOLDER = "/placeholders/hero-placeholder.svg";
export const HERO_MOBILE_PLACEHOLDER = "/placeholders/hero-mobile-placeholder.svg";

export interface StorefrontSiteSettings {
  tagline: string;
  businessName: string;
  gstin: string;
  email: string;
  phone: string;
  address: string;
  supportHours: string;
  whatsappMessage: string;
  socialLinks: SocialLink[];
  /** Standard shipping fee in integer paise below ₹999, or null when unset. Never invented. */
  shippingFeePaise: number | null;
}

export interface DbHeroSlideRow {
  id: string;
  sort_order: number;
  eyebrow: string | null;
  headline_line1: string | null;
  headline_line2: string | null;
  text: string | null;
  cta_label: string | null;
  cta_href: string | null;
  desktop_image_url: string | null;
  mobile_image_url: string | null;
  image_alt: string | null;
  focus: string | null;
  is_active: boolean;
}

export interface DbAnnouncementRow {
  id: string;
  message: string;
  sort_order: number;
  is_active: boolean;
}

export interface DbSiteSettingRow {
  key: string;
  value: unknown;
}

export interface StorefrontContentClient {
  from(table: string): {
    select<T = unknown>(columns: string): {
      eq(column: string, value: boolean): PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
    } & PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
  };
}

export function isValidInternalPath(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;
  if (trimmed.includes("\\") || trimmed.includes("://") || /[\r\n\t]/.test(trimmed)) return false;
  return true;
}

export function mapDbHeroSlide(row: DbHeroSlideRow): HeroSlide {
  const safeHref = isValidInternalPath(row.cta_href) ? row.cta_href!.trim() : "/collections/all";
  const desktopImage = row.desktop_image_url?.trim() || HERO_DESKTOP_PLACEHOLDER;
  const mobileImage = row.mobile_image_url?.trim() || desktopImage || HERO_MOBILE_PLACEHOLDER;

  return {
    id: row.id,
    eyebrow: row.eyebrow?.trim() ?? "",
    headline: {
      line1: row.headline_line1?.trim() ?? "",
      line2: row.headline_line2?.trim() ?? "",
    },
    text: row.text?.trim() ?? "",
    ctaLabel: row.cta_label?.trim() || "Shop now",
    ctaHref: safeHref,
    desktopImage,
    mobileImage,
    imageAlt: row.image_alt?.trim() || row.headline_line1?.trim() || "Gatistwam banner",
    focus: row.focus?.trim() || "center",
  };
}

function readStringSetting(map: Map<string, unknown>, key: string): string | undefined {
  const raw = map.get(key);
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function readNonNegativeIntSetting(map: Map<string, unknown>, key: string): number | null {
  const raw = map.get(key);
  if (typeof raw === "number" && Number.isInteger(raw) && raw >= 0) {
    return raw;
  }
  return null;
}

export function getSampleSiteSettings(): StorefrontSiteSettings {
  return {
    tagline: siteConfig.tagline,
    businessName: siteConfig.businessName,
    gstin: siteConfig.gstin,
    email: siteConfig.email,
    phone: siteConfig.phone,
    address: siteConfig.address,
    supportHours: siteConfig.supportHours,
    whatsappMessage: siteConfig.whatsappMessage,
    socialLinks: sampleSocialLinks,
    shippingFeePaise: null,
  };
}

export function mapDbSiteSettings(rows: DbSiteSettingRow[]): StorefrontSiteSettings {
  const map = new Map<string, unknown>(rows.map((row) => [row.key, row.value]));

  const socialLinks: SocialLink[] = [];
  const instagram = readStringSetting(map, "social_instagram");
  const facebook = readStringSetting(map, "social_facebook");
  const pinterest = readStringSetting(map, "social_pinterest");

  if (instagram && isSafeExternalUrl(instagram)) {
    socialLinks.push({ label: "Instagram", href: instagram });
  }
  if (facebook && isSafeExternalUrl(facebook)) {
    socialLinks.push({ label: "Facebook", href: facebook });
  }
  if (pinterest && isSafeExternalUrl(pinterest)) {
    socialLinks.push({ label: "Pinterest", href: pinterest });
  }

  return {
    tagline: readStringSetting(map, "tagline") ?? siteConfig.tagline,
    businessName: readStringSetting(map, "business_name") ?? siteConfig.businessName,
    gstin: readStringSetting(map, "gstin") ?? siteConfig.gstin,
    email: readStringSetting(map, "email") ?? siteConfig.email,
    phone: readStringSetting(map, "phone") ?? siteConfig.phone,
    address: readStringSetting(map, "address") ?? siteConfig.address,
    supportHours: readStringSetting(map, "support_hours") ?? siteConfig.supportHours,
    whatsappMessage: readStringSetting(map, "whatsapp_message") ?? siteConfig.whatsappMessage,
    socialLinks,
    shippingFeePaise: readNonNegativeIntSetting(map, "shipping_fee_paise"),
  };
}

function createAnonContentClient(): StorefrontContentClient {
  const env = getServerEnv();
  if (env.CATALOG_SOURCE !== "supabase") {
    throw new Error("Supabase content requested while CATALOG_SOURCE is not 'supabase'");
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) as unknown as StorefrontContentClient;
}

export async function fetchHeroSlides(
  options?: { env?: Record<string, string | undefined>; client?: StorefrontContentClient },
): Promise<HeroSlide[]> {
  if (readCatalogSource(options?.env) !== "supabase") {
    return sampleHeroSlides;
  }

  const client = options?.client ?? createAnonContentClient();
  const result = await client
    .from("hero_slides")
    .select<DbHeroSlideRow>(
      "id, sort_order, eyebrow, headline_line1, headline_line2, text, cta_label, cta_href, desktop_image_url, mobile_image_url, image_alt, focus, is_active",
    )
    .eq("is_active", true);

  if (result.error) {
    throw new Error(`Supabase query failed for "hero_slides": ${result.error.message}`);
  }

  return (result.data ?? [])
    .filter((row) => row.is_active)
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
    .map(mapDbHeroSlide);
}

export async function fetchAnnouncements(
  options?: { env?: Record<string, string | undefined>; client?: StorefrontContentClient },
): Promise<string[]> {
  if (readCatalogSource(options?.env) !== "supabase") {
    return sampleAnnouncements;
  }

  const client = options?.client ?? createAnonContentClient();
  const result = await client
    .from("announcements")
    .select<DbAnnouncementRow>("id, message, sort_order, is_active")
    .eq("is_active", true);

  if (result.error) {
    throw new Error(`Supabase query failed for "announcements": ${result.error.message}`);
  }

  return (result.data ?? [])
    .filter((row) => row.is_active && row.message.trim().length > 0)
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
    .map((row) => row.message.trim());
}

export async function fetchSiteSettings(
  options?: { env?: Record<string, string | undefined>; client?: StorefrontContentClient },
): Promise<StorefrontSiteSettings> {
  if (readCatalogSource(options?.env) !== "supabase") {
    return getSampleSiteSettings();
  }

  const client = options?.client ?? createAnonContentClient();
  const result = await client
    .from("site_settings")
    .select<DbSiteSettingRow>("key, value");

  if (result.error) {
    throw new Error(`Supabase query failed for "site_settings": ${result.error.message}`);
  }

  return mapDbSiteSettings(result.data ?? []);
}

export const getHeroSlides = cache(() => fetchHeroSlides());
export const getAnnouncements = cache(() => fetchAnnouncements());
export const getSiteSettings = cache(() => fetchSiteSettings());
