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
  z
    .string()
    .trim()
    .min(1)
    .transform((value) =>
      value.startsWith("http://") || value.startsWith("https://")
        ? { url: value, file: null, publicId: null, alt: null }
        : { file: value, url: null, publicId: null, alt: null },
    ),
  z
    .object({
      file: z.string().trim().min(1).optional(),
      filename: z.string().trim().min(1).optional(),
      url: z
        .string()
        .trim()
        .url("Image url must be a valid URL")
        .refine((v) => v.startsWith("http://") || v.startsWith("https://"), {
          message: "Image url must start with http:// or https://",
        })
        .optional(),
      publicId: optionalText,
      public_id: optionalText,
      alt: optionalText,
    })
    .refine((value) => Boolean(value.url || value.file || value.filename), {
      message: "Image entry must specify url, file, or filename",
    })
    .transform((value) => ({
      url: value.url ?? null,
      file: value.url ? null : (value.file ?? value.filename ?? null),
      publicId: value.publicId ?? value.public_id ?? null,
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

function derivePublicIdFromUrl(imageUrl) {
  const parsed = new URL(imageUrl);
  const marker = "/image/upload/";
  const idx = parsed.pathname.indexOf(marker);
  let rest = idx === -1 ? parsed.pathname.replace(/^\/+/, "") : parsed.pathname.slice(idx + marker.length);
  // Strip optional Cloudinary version prefix like v1798102222/
  rest = rest.replace(/^v\d+\//, "");
  // Strip file extension
  rest = rest.replace(/\.[a-z0-9]+$/i, "");
  return rest || path.parse(parsed.pathname).name;
}

function collectReferencedImages(catalogue) {
  const localFiles = new Set();
  const remoteUrls = new Set();
  for (const category of catalogue.categories) {
    if (category.image) {
      if (category.image.startsWith("http://") || category.image.startsWith("https://")) {
        remoteUrls.add(category.image);
      } else {
        localFiles.add(category.image);
      }
    }
  }
  for (const product of catalogue.products) {
    for (const img of product.images ?? []) {
      if (img.url) {
        remoteUrls.add(img.url);
      } else if (img.file) {
        localFiles.add(img.file);
      }
    }
  }
  return {
    localFiles: Array.from(localFiles),
    remoteUrls: Array.from(remoteUrls),
  };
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
  const { localFiles, remoteUrls } = collectReferencedImages(catalogue);
  const missingImages = localFiles.filter(
    (fileName) => !fs.existsSync(path.join(SEED_IMAGES_DIR, fileName)),
  );

  console.log("=== Seed dry run plan ===");
  console.log(`Categories: ${catalogue.categories.length}`);
  console.log(`Products: ${catalogue.products.length}`);
  console.log(`Local images to upload: ${localFiles.length}`);
  console.log(`Existing Cloudinary URLs (no re-upload): ${remoteUrls.length}`);

  for (const product of catalogue.products) {
    const variants = product.variants ?? [];
    const images = product.images ?? [];
    const totalStock = variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
    const cat = product.categorySlug ?? product.category_slug ?? "(none)";
    const localCount = images.filter((i) => Boolean(i.file)).length;
    const urlCount = images.filter((i) => Boolean(i.url)).length;
    console.log(
      `  - ${product.slug} | category=${cat} | variants=${variants.length} | images=${images.length} (url=${urlCount}, local=${localCount}) | stock=${totalStock}`,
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
  const catalogue = loadAndValidateCatalogue();
  const { localFiles, remoteUrls } = collectReferencedImages(catalogue);
  const requiredVars = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
  if (localFiles.length > 0) {
    requiredVars.push("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET");
  }
  requireEnv(requiredVars);

  const missingImages = localFiles.filter(
    (fileName) => !fs.existsSync(path.join(SEED_IMAGES_DIR, fileName)),
  );
  if (missingImages.length > 0) {
    console.error(`Missing image file(s) in seed-images/: ${missingImages.join(", ")}`);
    process.exit(1);
  }

  // 1. Upload only local image files to Cloudinary; reuse existing URLs directly
  const uploadedByFile = new Map();
  if (localFiles.length > 0) {
    const cloudinaryCreds = {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      apiSecret: process.env.CLOUDINARY_API_SECRET,
    };
    for (const fileName of localFiles) {
      const uploaded = await uploadToCloudinary(fileName, cloudinaryCreds);
      uploadedByFile.set(fileName, uploaded);
    }
  }

  // 2. Seed Supabase with service role key
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let categoriesSeeded = 0;
  let productsSeeded = 0;
  let productsUpdated = 0;
  let imagesSeeded = 0;
  let variantsInserted = 0;
  let variantsSkipped = 0;

  const categoryIdBySlug = new Map();

  if (catalogue.categories.length > 0) {
    const categoryRows = catalogue.categories.map((cat, index) => {
      const isRemote =
        cat.image && (cat.image.startsWith("http://") || cat.image.startsWith("https://"));
      const uploaded = !isRemote && cat.image ? uploadedByFile.get(cat.image) : null;
      return {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        image_url: isRemote ? cat.image : (uploaded?.secure_url ?? null),
        image_public_id: isRemote
          ? derivePublicIdFromUrl(cat.image)
          : (uploaded?.public_id ?? null),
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

  // Look up existing products so re-runs never overwrite status
  const productSlugs = catalogue.products.map((p) => p.slug);
  const existingProductBySlug = new Map();
  if (productSlugs.length > 0) {
    const { data: existingProducts, error: existingProdError } = await supabase
      .from("products")
      .select("id, slug, status")
      .in("slug", productSlugs);
    if (existingProdError) {
      throw new Error(`Failed to look up existing products: ${existingProdError.message}`);
    }
    for (const row of existingProducts ?? []) {
      existingProductBySlug.set(row.slug, row);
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

    const baseProductFields = {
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
    };

    const existingProduct = existingProductBySlug.get(product.slug);
    let productId;

    if (existingProduct) {
      // Preserve existing status on re-run
      const { error: updateError } = await supabase
        .from("products")
        .update(baseProductFields)
        .eq("id", existingProduct.id);
      if (updateError) {
        throw new Error(`Failed to update product "${product.slug}": ${updateError.message}`);
      }
      productId = existingProduct.id;
      productsUpdated += 1;
    } else {
      const { data: insertedProduct, error: insertError } = await supabase
        .from("products")
        .insert({
          slug: product.slug,
          ...baseProductFields,
          status: product.status ?? "draft",
        })
        .select("id, slug")
        .single();
      if (insertError || !insertedProduct) {
        throw new Error(
          `Failed to insert product "${product.slug}": ${insertError?.message ?? "no row returned"}`,
        );
      }
      productId = insertedProduct.id;
      productsSeeded += 1;
    }

    // Replace product images (delete then insert, deduplicated by url)
    const { error: delImgError } = await supabase
      .from("product_images")
      .delete()
      .eq("product_id", productId);
    if (delImgError) {
      throw new Error(`Failed to clear images for "${product.slug}": ${delImgError.message}`);
    }

    const seenUrls = new Set();
    const imageRows = [];
    for (const img of product.images ?? []) {
      const resolvedUrl = img.url ?? uploadedByFile.get(img.file)?.secure_url;
      const resolvedPublicId = img.url
        ? (img.publicId ?? derivePublicIdFromUrl(img.url))
        : uploadedByFile.get(img.file)?.public_id;
      if (!resolvedUrl || !resolvedPublicId || seenUrls.has(resolvedUrl)) continue;
      seenUrls.add(resolvedUrl);
      imageRows.push({
        product_id: productId,
        public_id: resolvedPublicId,
        url: resolvedUrl,
        alt: img.alt,
        sort_order: imageRows.length,
      });
    }

    if (imageRows.length > 0) {
      const { error: insImgError } = await supabase.from("product_images").insert(imageRows);
      if (insImgError) {
        throw new Error(`Failed to insert images for "${product.slug}": ${insImgError.message}`);
      }
      imagesSeeded += imageRows.length;
    }

    // Insert only new variants by sku; never overwrite stock or prices of existing variants
    const variants = product.variants ?? [];
    if (variants.length > 0) {
      const normalizedVariants = variants.map((variant, index) => ({
        product_id: productId,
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

      const skus = normalizedVariants.map((v) => v.sku);
      const { data: existingVariants, error: existingVarError } = await supabase
        .from("product_variants")
        .select("sku")
        .in("sku", skus);
      if (existingVarError) {
        throw new Error(
          `Failed to look up existing variants for "${product.slug}": ${existingVarError.message}`,
        );
      }

      const existingSkus = new Set((existingVariants ?? []).map((v) => v.sku));
      const newVariants = normalizedVariants.filter((v) => !existingSkus.has(v.sku));
      variantsSkipped += normalizedVariants.length - newVariants.length;

      if (newVariants.length > 0) {
        const { error: varError } = await supabase.from("product_variants").insert(newVariants);
        if (varError) {
          throw new Error(`Failed to insert variants for "${product.slug}": ${varError.message}`);
        }
        variantsInserted += newVariants.length;
      }
    }
  }

  console.log("=== Seed summary ===");
  console.log(`Local images uploaded: ${uploadedByFile.size}`);
  console.log(`Existing Cloudinary URLs reused: ${remoteUrls.length}`);
  console.log(`Categories upserted: ${categoriesSeeded}`);
  console.log(`Products inserted: ${productsSeeded} | updated (status preserved): ${productsUpdated}`);
  console.log(`Product images replaced: ${imagesSeeded}`);
  console.log(`Product variants inserted: ${variantsInserted} | skipped (existing price/stock preserved): ${variantsSkipped}`);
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
