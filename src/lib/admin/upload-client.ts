import { getCloudinaryUploadSignatureAction } from "./media-actions";
import { validateClientImageFile, type CloudinaryUploadFolder } from "./cloudinary";

export interface CloudinaryUploadSuccess {
  publicId: string;
  url: string;
  format?: string;
  bytes?: number;
}

export async function uploadImageDirectToCloudinary({
  file,
  folder,
  onProgress,
}: {
  file: File;
  folder: CloudinaryUploadFolder;
  onProgress?: (percent: number) => void;
}): Promise<{ ok: true; result: CloudinaryUploadSuccess } | { ok: false; error: string }> {
  const clientError = validateClientImageFile(file);
  if (clientError) {
    return { ok: false, error: clientError };
  }

  const sigResult = await getCloudinaryUploadSignatureAction(folder);
  if (!sigResult.ok) {
    return { ok: false, error: sigResult.error };
  }

  const { params } = sigResult;

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", params.uploadUrl);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onerror = () => {
      resolve({ ok: false, error: "Network error while uploading. Please retry." });
    };

    xhr.onload = () => {
      try {
        const payload = JSON.parse(xhr.responseText) as {
          public_id?: string;
          secure_url?: string;
          format?: string;
          bytes?: number;
          error?: { message?: string };
        };

        if (xhr.status < 200 || xhr.status >= 300 || !payload.public_id || !payload.secure_url) {
          resolve({
            ok: false,
            error: payload.error?.message ?? "Cloudinary rejected the upload. Please retry.",
          });
          return;
        }

        onProgress?.(100);
        resolve({
          ok: true,
          result: {
            publicId: payload.public_id,
            url: payload.secure_url,
            format: payload.format,
            bytes: payload.bytes,
          },
        });
      } catch {
        resolve({ ok: false, error: "Unexpected response from Cloudinary." });
      }
    };

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", params.apiKey);
    formData.append("timestamp", String(params.timestamp));
    formData.append("signature", params.signature);
    formData.append("folder", params.folder);
    formData.append("allowed_formats", params.allowedFormats);

    xhr.send(formData);
  });
}
