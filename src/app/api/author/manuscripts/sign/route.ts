import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext, hasAnyRole } from "@/lib/permissions/rbac";
import { manuscriptSignRequestSchema } from "@/lib/validation/author";

/**
 * Issues a signed upload URL for private Supabase Storage buckets
 * ('book-previews' or 'manuscript-drafts') ONLY after verifying the
 * authenticated author owns the target book.
 */
export async function POST(request: NextRequest) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json(
      { error: { code: "NOT_CONFIGURED", message: "Supabase storage is not configured in .env.local." } },
      { status: 503 },
    );
  }

  const user = await getCurrentUserContext();
  if (!user || !hasAnyRole(user, ["author", "publishing_admin", "super_admin"])) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Author or Publishing Admin role required." } },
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

  const parsed = manuscriptSignRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid manuscript upload parameters.",
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  // Verify book ownership via user-scoped RLS client
  const supabase = await createSupabaseServerClient();
  const { data: ownedBook } = await supabase
    .from("books")
    .select("id")
    .eq("id", parsed.data.bookId)
    .maybeSingle();

  if (!ownedBook) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "You do not have permission to upload files for this book." } },
      { status: 403 },
    );
  }

  const bucket =
    parsed.data.fileType === "manuscript_draft" ? "manuscript-drafts" : "book-previews";
  const safeName = parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${parsed.data.bookId}/${Date.now()}-${safeName}`;

  const admin = createSupabaseAdminClient();
  const { data: signed, error: signErr } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(storagePath);

  if (signErr || !signed) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to create signed upload URL." } },
      { status: 500 },
    );
  }

  // Register pending file record
  await admin.from("book_files").insert({
    book_id: parsed.data.bookId,
    file_type: parsed.data.fileType,
    storage_bucket: bucket,
    storage_path: storagePath,
    original_filename: parsed.data.filename,
    mime_type: parsed.data.mimeType,
    file_size_bytes: parsed.data.fileSizeBytes,
    approval_status: "pending",
    uploaded_by: user.id,
  });

  return NextResponse.json(
    {
      data: {
        bucket,
        path: storagePath,
        signedUrl: signed.signedUrl,
        token: signed.token,
      },
    },
    { status: 200 },
  );
}
