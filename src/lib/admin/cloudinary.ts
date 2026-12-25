import { z } from "zod";

export const ALLOWED_UPLOAD_FOLDERS = [
  "gatistwam/products",
  "gatistwam/categories",
  "gatistwam/hero",
] as const;
export type CloudinaryUploadFolder = (typeof ALLOWED_UPLOAD_FOLDERS)[number];

export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALLOWED_IMAGE_FORMATS = "jpg,jpeg,png,webp";
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export const uploadFolderSchema = z.enum(ALLOWED_UPLOAD_FOLDERS);

export const uploadedImageResultSchema = z.object({
  publicId: z
    .string()
    .trim()
    .min(1, "Missing Cloudinary public_id")
    .max(255, "public_id is too long")
    .refine((value) => !value.includes(".."), "Invalid public_id"),
  url: z
    .string()
    .trim()
    .url("Invalid image URL")
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return (
          parsed.protocol === "https:" &&
          parsed.hostname === "res.cloudinary.com" &&
          parsed.pathname.includes("/image/upload/")
        );
      } catch {
        return false;
      }
    }, "URL must be a Cloudinary HTTPS delivery link"),
  format: z.string().trim().toLowerCase().optional(),
  bytes: z.number().int().min(0).optional(),
});

export function validateClientImageFile(file: { type: string; size: number }): string | null {
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "Only JPG, PNG, and WebP images are allowed.";
  }
  if (file.size <= 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be 10 MB or smaller.";
  }
  return null;
}

export function verifyUploadedImageMatchesFolder(
  payload: z.infer<typeof uploadedImageResultSchema>,
  expectedFolder: CloudinaryUploadFolder,
  expectedCloudName?: string,
): { ok: true } | { ok: false; error: string } {
  if (!payload.publicId.startsWith(`${expectedFolder}/`)) {
    return {
      ok: false,
      error: `Uploaded image must be inside ${expectedFolder}.`,
    };
  }

  if (expectedCloudName) {
    const parsed = new URL(payload.url);
    const expectedPrefix = `/${expectedCloudName}/image/upload/`;
    if (!parsed.pathname.startsWith(expectedPrefix)) {
      return {
        ok: false,
        error: "Uploaded image does not match the configured Cloudinary account.",
      };
    }
  }

  if (payload.format && !ALLOWED_IMAGE_FORMATS.split(",").includes(payload.format)) {
    return { ok: false, error: "Unsupported image format returned by Cloudinary." };
  }

  if (payload.bytes !== undefined && payload.bytes > MAX_IMAGE_BYTES) {
    return { ok: false, error: "Uploaded image exceeds the 10 MB limit." };
  }

  return { ok: true };
}

export async function sha1HexWebCrypto(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export interface SignedUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: CloudinaryUploadFolder;
  allowedFormats: string;
  uploadUrl: string;
}

export async function signCloudinaryUpload({
  folder,
  cloudName,
  apiKey,
  apiSecret,
  timestamp = Math.floor(Date.now() / 1000),
}: {
  folder: CloudinaryUploadFolder;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  timestamp?: number;
}): Promise<SignedUploadParams> {
  const parsedFolder = uploadFolderSchema.parse(folder);
  const paramsToSign = `allowed_formats=${ALLOWED_IMAGE_FORMATS}&folder=${parsedFolder}&timestamp=${timestamp}`;
  const signature = await sha1HexWebCrypto(`${paramsToSign}${apiSecret}`);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder: parsedFolder,
    allowedFormats: ALLOWED_IMAGE_FORMATS,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  };
}
