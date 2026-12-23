import crypto from "crypto";

export const ALLOWED_MEDIA_FOLDERS = [
  "yuverse/covers",
  "yuverse/characters",
  "yuverse/authors",
  "yuverse/banners",
  "yuverse/promo",
  "yuverse/avatars",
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
    !secret.includes("your-cloudinary") &&
    !secret.includes("paste-your-cloudinary")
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

/**
 * Extracts a Cloudinary public_id from a res.cloudinary.com secure URL
 * strictly scoped to our cloud name and yuverse/* folders.
 */
export function extractCloudinaryPublicId(secureUrl: string): string | null {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  if (!cloudName || !secureUrl.startsWith(`https://res.cloudinary.com/${cloudName}/`)) {
    return null;
  }

  const match = secureUrl.match(/\/image\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+(?:\?.*)?$/);
  const publicId = match?.[1] ?? null;
  if (!publicId || !publicId.startsWith("yuverse/")) {
    return null;
  }
  return publicId;
}

/**
 * Permanently removes a replaced/orphaned Yuverse image from Cloudinary.
 * Server-only; safely no-ops for non-Cloudinary URLs or unconfigured dev envs.
 */
export async function destroyCloudinaryAssetByUrl(secureUrl: string | null | undefined): Promise<boolean> {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: Cloudinary destroy must only run on the server.");
  }
  if (!secureUrl || !isCloudinaryConfigured()) {
    return false;
  }

  const publicId = extractCloudinaryPublicId(secureUrl);
  if (!publicId) {
    return false;
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET ?? "";
  const timestamp = Math.floor(Date.now() / 1000);

  const toSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  const body = new URLSearchParams({
    public_id: publicId,
    api_key: apiKey,
    timestamp: String(timestamp),
    signature,
  });

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { result?: string };
    return json.result === "ok" || json.result === "not found";
  } catch (err) {
    console.error("[Yuverse Cloudinary] Failed to destroy old asset:", err);
    return false;
  }
}
