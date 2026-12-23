import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUserContext, hasAnyRole } from "@/lib/permissions/rbac";
import {
  destroyCloudinaryAssetByUrl,
  extractCloudinaryPublicId,
  isCloudinaryConfigured,
} from "@/lib/cloudinary/sign";

const destroySchema = z.object({
  url: z.string().url(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUserContext();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Please sign in first." } },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid JSON payload." } },
      { status: 400 },
    );
  }

  const parsed = destroySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Valid Cloudinary URL required." } },
      { status: 400 },
    );
  }

  const publicId = extractCloudinaryPublicId(parsed.data.url);
  const isEditorial = hasAnyRole(user, ["author", "publishing_admin", "super_admin"]);
  if (!isEditorial && (!publicId || !publicId.startsWith("yuverse/avatars/"))) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Media deletion requires Author or Admin role." } },
      { status: 403 },
    );
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ data: { destroyed: false } }, { status: 200 });
  }

  const destroyed = await destroyCloudinaryAssetByUrl(parsed.data.url);
  return NextResponse.json({ data: { destroyed } }, { status: 200 });
}
