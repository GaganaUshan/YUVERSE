import crypto from "crypto";

export const ALLOWED_MEDIA_FOLDERS = [
  "yuverse/covers",
  "yuverse/characters",
  "yuverse/authors",
  "yuverse/banners",
  "yuverse/promo",
] as const;

export type MediaFolder = (typeof ALLOWED_MEDIA_FOLDERS)[number];

export interface CloudinarySignedParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: MediaFolder;
  signature: string;
  uploadUrl: string;
}

export function isCloudinaryConfigured(): boolean {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY ?? "";
  const secret = process.env.CLOUDINARY_API_SECRET ?? "";

  return (
    cloud.length > 0 &&
    !cloud.includes("your-cloud-name") &&
    apiKey.length > 0 &&
    !apiKey.includes("your-cloudinary") &&
    secret.length > 0 &&
    !secret.includes("your-cloudinary")
  );
}

/**
 * Generates server-signed Cloudinary upload parameters using SHA-1.
 * Never exposes CLOUDINARY_API_SECRET to the browser.
 */
export function generateCloudinaryUploadSignature(folder: MediaFolder): CloudinarySignedParams {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: Cloudinary signing must only run on the server.");
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET ?? "";

  if (!isCloudinaryConfigured()) {
    throw new Error("Cloudinary credentials are not configured in environment variables.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  };
}
