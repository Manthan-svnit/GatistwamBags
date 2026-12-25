"use client";

export interface ImageLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

const CLOUDINARY_HOST = "res.cloudinary.com";
const CLOUDINARY_UPLOAD_MARKER = "/image/upload/";
const LOADER_TRANSFORM_RE = /^f_auto,q_(?:auto|\d+),c_limit,w_\d+$/;
const ANY_TRANSFORM_TOKEN_RE = /^[a-z]{1,3}_[^,/]+$/;

function isTransformSegment(segment: string): boolean {
  if (!segment) return false;
  // Version segments look like "v1712345678"
  if (/^v\d+$/.test(segment)) return false;
  const tokens = segment.split(",");
  return tokens.length > 0 && tokens.every((token) => ANY_TRANSFORM_TOKEN_RE.test(token));
}

function appendWidthParam(src: string, width: number): string {
  const hashIndex = src.indexOf("#");
  const hash = hashIndex >= 0 ? src.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? src.slice(0, hashIndex) : src;
  const separator = withoutHash.includes("?") ? "&" : "?";
  return `${withoutHash}${separator}w=${width}${hash}`;
}

export default function cloudinaryImageLoader({ src, width, quality }: ImageLoaderParams): string {
  const transform = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;

  if (src.startsWith("http://") || src.startsWith("https://")) {
    try {
      const url = new URL(src);
      if (url.hostname === CLOUDINARY_HOST) {
        const markerIndex = url.pathname.indexOf(CLOUDINARY_UPLOAD_MARKER);
        if (markerIndex !== -1) {
          const prefix = url.pathname.slice(0, markerIndex + CLOUDINARY_UPLOAD_MARKER.length);
          const rest = url.pathname.slice(markerIndex + CLOUDINARY_UPLOAD_MARKER.length);
          const slashIndex = rest.indexOf("/");
          const firstSegment = slashIndex === -1 ? rest : rest.slice(0, slashIndex);
          const remainder = slashIndex === -1 ? "" : rest.slice(slashIndex + 1);

          if (LOADER_TRANSFORM_RE.test(firstSegment)) {
            url.pathname = remainder ? `${prefix}${transform}/${remainder}` : `${prefix}${transform}`;
            return url.toString();
          }

          if (isTransformSegment(firstSegment)) {
            // Leave pre-existing custom Cloudinary transforms untouched so transforms are never stacked twice.
            return src;
          }

          url.pathname = `${prefix}${transform}/${rest}`;
          return url.toString();
        }
      }
    } catch {
      // Fall through to local/generic width param handling
    }
  }

  return appendWidthParam(src, width);
}
