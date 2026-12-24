// Do not re-run this after the client starts editing products in the admin panel: it replaces the photos and options of the seeded products.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const ROOT_DIR = process.cwd();
const CATALOGUE_PATH = path.join(ROOT_DIR, "scripts", "seed", "catalogue.json");
const SEED_IMAGES_DIR = path.join(ROOT_DIR, "seed-images");

const args = new Set(process.argv.slice(2));
const isDryRun = args.has("--dry-run");
const isVerify = args.has("--verify");

const slugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Must be lowercase kebab-case");

function emptyToNull(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  }
  return value;
}

function priceToNullableInt(value) {
  if (value === undefined || value === null || value === "") return null;
  const num = typeof value === "string" ? Number(value.trim()) : value;
  if (!Number.isFinite(num) || num === 0) return null;
  return Math.round(num);
}

const optionalText = z.preprocess(emptyToNull, z.string().nullable().optional()).transform((v) => v ?? null);

const optionalPrice = z
  .preprocess(priceToNullableInt, z.number().int().positive().nullable().optional())
  .transform((v) => v ?? null);

const categorySchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1),
  description: optionalText,
  image: optionalText,
  sortOrder: z.number().int().optional(),
  sort_order: z.number().int().optional(),
  isActive: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

const imageSchema = z.union([
  z.string().trim().min(1).transform((file) => ({ file, alt: null })),
  z
    .object({
      file: z.string().trim().min(1).optional(),
      filename: z.string().trim().min(1).optional(),
      alt: optionalText,
    })
    .refine((value) => Boolean(value.file || value.filename), {
      message: "Image entry must specify file or filename",
    })
    .transform((value) => ({
      file: value.file ?? value.filename,
      alt: value.alt,
    })),
]);

const variantSchema = z
  .object({
    sku: optionalText,
    label: optionalText,
    color: optionalText,
    size: optionalText,
    pricePaise: optionalPrice,
    price_paise: optionalPrice,
    mrpPaise: optionalPrice,
    mrp_paise: optionalPrice,
    stock: z.preprocess(
      (v) => (v === undefined || v === null || v === "" ? 0 : v),
      z.number().int().min(0),
    ),
    sortOrder: z.number().int().optional(),
    sort_order: z.number().int().optional(),
    isActive: z.boolean().optional(),
    is_active: z.boolean().optional(),
  })
  .transform((v) => {
    const pricePaise = v.pricePaise ?? v.price_paise ?? null;
    const rawMrp = v.mrpPaise ?? v.mrp_paise ?? null;
    const mrpPaise = rawMrp !== null && (pricePaise === null || rawMrp > pricePaise) ? rawMrp : null;
    return {
      sku: v.sku,
      label: v.label,
      color: v.color,
      size: v.size,
      pricePaise,
      mrpPaise,
      stock: v.stock,
      sortOrder: v.sortOrder ?? v.sort_order ?? null,
      isActive: v.isActive ?? v.is_active ?? true,
    };
  });

const productSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1),
  categorySlug: optionalText,
  category_slug: optionalText,
  shortDescription: optionalText,
  short_description: optionalText,
  description: optionalText,
  material: optionalText,
  dimensions: optionalText,
  care: optionalText,
  badges: z.array(z.string().trim().min(1)).optional(),
  isNew: z.boolean().optional(),
  is_new: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  is_best_seller: z.boolean().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  images: z.array(imageSchema).optional(),
  variants: z.array(variantSchema).optional(),
});

const catalogueSchema = z.object({
  categories: z.array(categorySchema).default([]),
  products: z.array(productSchema).default([]),
});

function requireEnv(names) {
  const missing = names.filter((name) => {
    const value = process.env[name];
    return !value || value.trim().length === 0;
  });
  if (missing.length > 0) {
    console.error(`Missing required environment variable(s): ${missing.join(", ")}`);
    process.exit(1);
  }
}

function loadAndValidateCatalogue() {
  if (!fs.existsSync(CATALOGUE_PATH)) {
    console.error(`Catalogue file not found: ${CATALOGUE_PATH}`);
    process.exit(1);
  }

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(CATALOGUE_PATH, "utf8"));
  } catch (error) {
    console.error(`Failed to parse ${CATALOGUE_PATH}:`, error instanceof Error ? error.message : error);
    process.exit(1);
  }

  const parsed = catalogueSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("Invalid scripts/seed/catalogue.json:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".") || "<root>"}: ${issue.message}`);
    }
    process.exit(1);
  }

  return parsed.data;
}

function collectReferencedImages(catalogue) {
  const files = new Set();
  for (const category of catalogue.categories) {
    if (category.image) files.add(category.image);
  }
  for (const product of catalogue.products) {
    for (const img of product.images ?? []) {
      files.add(img.file);
    }
  }
  return Array.from(files);
}

function guessMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".svg") return "image/svg+xml";
  return "application/octet-stream";
}

async function uploadToCloudinary(fileName, { cloudName, apiKey, apiSecret }) {
  const fullPath = path.join(SEED_IMAGES_DIR, fileName);
  const baseName = path.parse(fileName).name;
  const publicId = `gatistwam/products/${baseName}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const overwrite = "true";

  const paramsToSign = `overwrite=${overwrite}&public_id=${publicId}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash("sha1")
    .update(`${paramsToSign}${apiSecret}`)
    .digest("hex");

  const buffer = fs.readFileSync(fullPath);
  const formData = new FormData();
  formData.append("file", new Blob([buffer], { type: guessMimeType(fullPath) }), path.basename(fullPath));
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp);
  formData.append("signature", signature);
  formData.append("public_id", publicId);
  formData.append("overwrite", overwrite);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Cloudinary upload failed for ${fileName} (${response.status}): ${body}`);
  }

  const result = await response.json();
  return {
    public_id: result.public_id,
    secure_url: result.secure_url,
  };
}

function runDryRun() {
  const catalogue = loadAndValidateCatalogue();
  const referencedImages = collectReferencedImages(catalogue);
  const missingImages = referencedImages.filter(
    (fileName) => !fs.existsSync(path.join(SEED_IMAGES_DIR, fileName)),
  );

  console.log("=== Seed dry run plan ===");
  console.log(`Categories: ${catalogue.categories.length}`);
  console.log(`Products: ${catalogue.products.length}`);
  console.log(`Referenced images: ${referencedImages.length}`);

  for (const product of catalogue.products) {
    const variants = product.variants ?? [];
    const images = product.images ?? [];
    const totalStock = variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
    const cat = product.categorySlug ?? product.category_slug ?? "(none)";
    console.log(
      `  - ${product.slug} | category=${cat} | variants=${variants.length} | images=${images.length} | stock=${totalStock}`,
    );
  }

  if (missingImages.length > 0) {
    console.error(`Missing image file(s) in seed-images/: ${missingImages.join(", ")}`);
    process.exit(1);
  }

  console.log("Dry run complete. No network calls were made.");
}

async function runVerify() {
  requireEnv(["SUPABASE_URL", "SUPABASE_ANON_KEY"]);

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let failed = false;
  const report = (label, ok, detail) => {
    console.log(`${ok ? "PASS" : "FAIL"} ${label}: ${detail}`);
    if (!ok) failed = true;
  };

  const countTable = async (table, extraFilter) => {
    let query = supabase.from(table).select("*", { count: "exact", head: true });
    if (extraFilter) query = extraFilter(query);
    const { count, error } = await query;
    return { count, error };
  };

  const cats = await countTable("categories");
  report("read categories", !cats.error, cats.error ? cats.error.message : `${cats.count ?? 0} rows`);

  const prods = await countTable("products", (q) => q.eq("status", "published"));
  report(
    "read published products",
    !prods.error,
    prods.error ? prods.error.message : `${prods.count ?? 0} rows`,
  );

  const vars = await countTable("product_variants");
  report(
    "read product_variants",
    !vars.error,
    vars.error ? vars.error.message : `${vars.count ?? 0} rows`,
  );

  const imgs = await countTable("product_images");
  report(
    "read product_images",
    !imgs.error,
    imgs.error ? imgs.error.message : `${imgs.count ?? 0} rows`,
  );

  const admins = await supabase.from("admin_users").select("user_id");
  const adminBlocked = Boolean(admins.error) || (admins.data?.length ?? 0) === 0;
  report(
    "block anon read admin_users",
    adminBlocked,
    admins.error
      ? `error (${admins.error.code ?? "RLS"})`
      : `${admins.data?.length ?? 0} rows visible`,
  );

  const insertAttempt = await supabase.from("categories").insert({
    slug: "rls-verify-should-fail",
    name: "Should Fail",
  });
  report(
    "block anon insert categories",
    Boolean(insertAttempt.error),
    insertAttempt.error ? `blocked (${insertAttempt.error.code ?? "RLS"})` : "UNEXPECTED SUCCESS",
  );

  if (failed) {
    process.exit(1);
  }
}

async function runSeed() {
  requireEnv([
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ]);

  const catalogue = loadAndValidateCatalogue();
  const referencedImages = collectReferencedImages(catalogue);
  const missingImages = referencedImages.filter(
    (fileName) => !fs.existsSync(path.join(SEED_IMAGES_DIR, fileName)),
  );
  if (missingImages.length > 0) {
    console.error(`Missing image file(s) in seed-images/: ${missingImages.join(", ")}`);
    process.exit(1);
  }

  // 1. Upload referenced images to Cloudinary
  const uploadedByFile = new Map();
  const cloudinaryCreds = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  };
  for (const fileName of referencedImages) {
    const uploaded = await uploadToCloudinary(fileName, cloudinaryCreds);
    uploadedByFile.set(fileName, uploaded);
  }

  // 2. Seed Supabase with service role key
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let categoriesSeeded = 0;
  let productsSeeded = 0;
  let imagesSeeded = 0;
  let variantsSeeded = 0;

  const categoryIdBySlug = new Map();

  if (catalogue.categories.length > 0) {
    const categoryRows = catalogue.categories.map((cat, index) => {
      const uploaded = cat.image ? uploadedByFile.get(cat.image) : null;
      return {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        image_url: uploaded?.secure_url ?? null,
        image_public_id: uploaded?.public_id ?? null,
        sort_order: cat.sortOrder ?? cat.sort_order ?? index,
        is_active: cat.isActive ?? cat.is_active ?? true,
      };
    });

    const { data, error } = await supabase
      .from("categories")
      .upsert(categoryRows, { onConflict: "slug" })
      .select("id, slug");

    if (error) {
      throw new Error(`Failed to upsert categories: ${error.message}`);
    }

    categoriesSeeded = data?.length ?? categoryRows.length;
    for (const row of data ?? []) {
      categoryIdBySlug.set(row.slug, row.id);
    }
  }

  // Include any pre-existing categories referenced by products
  const neededCategorySlugs = Array.from(
    new Set(
      catalogue.products
        .map((p) => p.categorySlug ?? p.category_slug)
        .filter((slug) => Boolean(slug) && !categoryIdBySlug.has(slug)),
    ),
  );
  if (neededCategorySlugs.length > 0) {
    const { data: existingCats, error } = await supabase
      .from("categories")
      .select("id, slug")
      .in("slug", neededCategorySlugs);
    if (error) {
      throw new Error(`Failed to look up categories: ${error.message}`);
    }
    for (const row of existingCats ?? []) {
      categoryIdBySlug.set(row.slug, row.id);
    }
  }

  for (const product of catalogue.products) {
    const categorySlug = product.categorySlug ?? product.category_slug ?? null;
    let categoryId = null;
    if (!categorySlug) {
      console.warn(`WARN product "${product.slug}": no categorySlug provided; storing category_id=NULL`);
    } else if (!categoryIdBySlug.has(categorySlug)) {
      console.warn(
        `WARN product "${product.slug}": unknown categorySlug "${categorySlug}"; storing category_id=NULL`,
      );
    } else {
      categoryId = categoryIdBySlug.get(categorySlug);
    }

    const { data: upsertedProduct, error: prodError } = await supabase
      .from("products")
      .upsert(
        {
          slug: product.slug,
          name: product.name,
          category_id: categoryId,
          short_description: product.shortDescription ?? product.short_description ?? null,
          description: product.description,
          material: product.material,
          dimensions: product.dimensions,
          care: product.care,
          badges: product.badges ?? [],
          is_new: product.isNew ?? product.is_new ?? false,
          is_featured: product.isFeatured ?? product.is_featured ?? false,
          is_best_seller: product.isBestSeller ?? product.is_best_seller ?? false,
          status: product.status ?? "draft",
        },
        { onConflict: "slug" },
      )
      .select("id, slug")
      .single();

    if (prodError || !upsertedProduct) {
      throw new Error(`Failed to upsert product "${product.slug}": ${prodError?.message ?? "no row returned"}`);
    }

    productsSeeded += 1;

    // Replace product images (delete then insert)
    const { error: delImgError } = await supabase
      .from("product_images")
      .delete()
      .eq("product_id", upsertedProduct.id);
    if (delImgError) {
      throw new Error(`Failed to clear images for "${product.slug}": ${delImgError.message}`);
    }

    const productImages = product.images ?? [];
    if (productImages.length > 0) {
      const imageRows = productImages.map((img, index) => {
        const uploaded = uploadedByFile.get(img.file);
        return {
          product_id: upsertedProduct.id,
          public_id: uploaded.public_id,
          url: uploaded.secure_url,
          alt: img.alt,
          sort_order: index,
        };
      });
      const { error: insImgError } = await supabase.from("product_images").insert(imageRows);
      if (insImgError) {
        throw new Error(`Failed to insert images for "${product.slug}": ${insImgError.message}`);
      }
      imagesSeeded += imageRows.length;
    }

    // Upsert variants on sku
    const variants = product.variants ?? [];
    if (variants.length > 0) {
      const variantRows = variants.map((variant, index) => ({
        product_id: upsertedProduct.id,
        sku: variant.sku ?? `${product.slug}-v${index + 1}`,
        label: variant.label,
        color: variant.color,
        size: variant.size,
        price_paise: variant.pricePaise,
        mrp_paise: variant.mrpPaise,
        stock: variant.stock,
        sort_order: variant.sortOrder ?? index,
        is_active: variant.isActive,
      }));
      const { error: varError } = await supabase
        .from("product_variants")
        .upsert(variantRows, { onConflict: "sku" });
      if (varError) {
        throw new Error(`Failed to upsert variants for "${product.slug}": ${varError.message}`);
      }
      variantsSeeded += variantRows.length;
    }
  }

  console.log("=== Seed summary ===");
  console.log(`Images uploaded: ${uploadedByFile.size}`);
  console.log(`Categories upserted: ${categoriesSeeded}`);
  console.log(`Products upserted: ${productsSeeded}`);
  console.log(`Product images replaced: ${imagesSeeded}`);
  console.log(`Product variants upserted: ${variantsSeeded}`);
}

async function main() {
  if (isDryRun) {
    runDryRun();
    return;
  }
  if (isVerify) {
    await runVerify();
    return;
  }
  await runSeed();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
