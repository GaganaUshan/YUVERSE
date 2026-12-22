import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUserContext, hasAnyRole } from "@/lib/permissions/rbac";
import {
  ALLOWED_MEDIA_FOLDERS,
  generateCloudinaryUploadSignature,
  isCloudinaryConfigured,
} from "@/lib/cloudinary/sign";

const signRequestSchema = z.object({
  folder: z.enum(ALLOWED_MEDIA_FOLDERS),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUserContext();
  if (
    !user ||
    !hasAnyRole(user, ["author", "publishing_admin", "super_admin"])
  ) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Media upload signing requires Author or Admin role." } },
      { status: 403 },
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

  const parsed = signRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid upload folder.",
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_CONFIGURED",
          message:
            "Cloudinary credentials are not configured yet. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env.local.",
        },
      },
      { status: 503 },
    );
  }

  const signed = generateCloudinaryUploadSignature(parsed.data.folder);
  return NextResponse.json({ data: signed }, { status: 200 });
}
