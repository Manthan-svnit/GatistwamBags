import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_BYTES,
  sha1HexWebCrypto,
  signCloudinaryUpload,
  uploadedImageResultSchema,
  validateClientImageFile,
  verifyUploadedImageMatchesFolder,
} from "./cloudinary";

describe("cloudinary helpers (Web Crypto)", () => {
  it("computes SHA-1 hex matching RFC 3174 test vector via Web Crypto", async () => {
    expect(await sha1HexWebCrypto("abc")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
  });

  it("signs allowed folders without returning apiSecret and rejects invalid folders", async () => {
    const signed = await signCloudinaryUpload({
      folder: "gatistwam/products",
      cloudName: "demo-cloud",
      apiKey: "demo-key",
      apiSecret: "super-secret",
      timestamp: 1700000000,
    });

    const expectedSig = await sha1HexWebCrypto(
      "allowed_formats=jpg,jpeg,png,webp&folder=gatistwam/products&timestamp=1700000000super-secret",
    );
    expect(signed.signature).toBe(expectedSig);
    expect(signed.uploadUrl).toBe("https://api.cloudinary.com/v1_1/demo-cloud/image/upload");
    expect(JSON.stringify(signed)).not.toContain("super-secret");

    await expect(
      signCloudinaryUpload({
        folder: "gatistwam/other" as never,
        cloudName: "demo-cloud",
        apiKey: "demo-key",
        apiSecret: "super-secret",
        timestamp: 1700000000,
      }),
    ).rejects.toThrow();
  });

  it("validates client image MIME types and 10 MB size limit", () => {
    expect(validateClientImageFile({ type: "image/jpeg", size: 1024 })).toBeNull();
    expect(validateClientImageFile({ type: "image/png", size: 1024 })).toBeNull();
    expect(validateClientImageFile({ type: "image/webp", size: MAX_IMAGE_BYTES })).toBeNull();
    expect(validateClientImageFile({ type: "image/gif", size: 1024 })).toMatch(/JPG, PNG, and WebP/);
    expect(validateClientImageFile({ type: "image/svg+xml", size: 1024 })).toMatch(/JPG, PNG, and WebP/);
    expect(validateClientImageFile({ type: "image/jpeg", size: 0 })).toMatch(/empty/i);
    expect(validateClientImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 })).toMatch(/10 MB/);
  });

  it("verifies uploaded result matches configured cloud name, folder, format, and size", () => {
    const valid = uploadedImageResultSchema.parse({
      publicId: "gatistwam/products/bag-1",
      url: "https://res.cloudinary.com/ept7egv6/image/upload/v1/gatistwam/products/bag-1.jpg",
      format: "jpg",
      bytes: 50000,
    });

    expect(verifyUploadedImageMatchesFolder(valid, "gatistwam/products", "ept7egv6")).toEqual({
      ok: true,
    });

    expect(verifyUploadedImageMatchesFolder(valid, "gatistwam/categories", "ept7egv6").ok).toBe(
      false,
    );
    expect(verifyUploadedImageMatchesFolder(valid, "gatistwam/products", "other-cloud").ok).toBe(
      false,
    );
    expect(
      verifyUploadedImageMatchesFolder({ ...valid, format: "svg" }, "gatistwam/products", "ept7egv6")
        .ok,
    ).toBe(false);
    expect(
      uploadedImageResultSchema.safeParse({
        publicId: "gatistwam/products/../escape",
        url: valid.url,
      }).success,
    ).toBe(false);
  });
});
