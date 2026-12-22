import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext, hasAnyRole } from "@/lib/permissions/rbac";
import { recordAuditLog } from "@/lib/utils/audit";

const adminBookFileSignSchema = z.object({
  bookId: z.string().uuid("Invalid book ID."),
  fileType: z.enum(["full_pdf", "full_epub", "preview_pdf", "preview_epub"]),
  filename: z.string().trim().min(3).max(200),
  mimeType: z.enum([
    "application/pdf",
    "application/epub+zip",
    "application/octet-stream",
  ]),
  fileSizeBytes: z.coerce.number().int().positive().max(100 * 1024 * 1024, "Maximum file size is 100 MB."),
});

/**
 * Issues a signed upload URL for private Supabase Storage buckets
 * ('book-full' for complete editions, 'book-previews' for 5-chapter previews).
 * Automatically creates the private bucket if missing and replaces any prior
 * active file of the same type for the target book.
 */
export async function POST(request: NextRequest) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json(
      { error: { code: "NOT_CONFIGURED", message: "Supabase storage is not configured." } },
      { status: 503 },
    );
  }

  const actor = await getCurrentUserContext();
  if (!actor || !hasAnyRole(actor, ["super_admin", "publishing_admin"])) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Publishing Admin or Super Admin role required." } },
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

  const parsed = adminBookFileSignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Please select a valid PDF or EPUB file (max 100 MB).",
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  const isPdf = parsed.data.fileType.endsWith("_pdf");
  const normalizedMime = isPdf ? "application/pdf" : "application/epub+zip";
  const bucket = parsed.data.fileType.startsWith("full_") ? "book-full" : "book-previews";
  const safeName = parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${parsed.data.bookId}/${parsed.data.fileType}/${Date.now()}-${safeName}`;

  const admin = createSupabaseAdminClient();

  // Ensure private bucket exists
  const { data: existingBucket } = await admin.storage.getBucket(bucket);
  if (!existingBucket) {
    await admin.storage.createBucket(bucket, {
      public: false,
      fileSizeLimit: 100 * 1024 * 1024,
      allowedMimeTypes: ["application/pdf", "application/epub+zip"],
    });
  }

  const { data: signed, error: signErr } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(storagePath);

  if (signErr || !signed) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: signErr?.message ?? "Failed to sign upload URL." } },
      { status: 500 },
    );
  }

  // Find previous current files of same type to clean up storage and mark non-current
  const { data: prevFiles } = await admin
    .from("book_files")
    .select("id, storage_bucket, storage_path")
    .eq("book_id", parsed.data.bookId)
    .eq("file_type", parsed.data.fileType)
    .eq("is_current", true);

  if (prevFiles && prevFiles.length > 0) {
    await admin
      .from("book_files")
      .update({ is_current: false })
      .eq("book_id", parsed.data.bookId)
      .eq("file_type", parsed.data.fileType)
      .eq("is_current", true);

    for (const prev of prevFiles) {
      if (prev.storage_bucket && prev.storage_path) {
        await admin.storage.from(prev.storage_bucket).remove([prev.storage_path]).catch(() => {});
      }
    }
  }

  const now = new Date().toISOString();
  const { data: inserted, error: insertErr } = await admin
    .from("book_files")
    .insert({
      book_id: parsed.data.bookId,
      file_type: parsed.data.fileType,
      storage_bucket: bucket,
      storage_path: storagePath,
      original_filename: parsed.data.filename,
      mime_type: normalizedMime,
      file_size_bytes: parsed.data.fileSizeBytes,
      approval_status: "approved",
      is_current: true,
      uploaded_by: actor.id,
      approved_by: actor.id,
      approved_at: now,
    })
    .select("id")
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: insertErr?.message ?? "Failed to save file record." } },
      { status: 500 },
    );
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "book_file.uploaded",
    entityType: "book_files",
    entityId: inserted.id,
    afterState: {
      book_id: parsed.data.bookId,
      file_type: parsed.data.fileType,
      bucket,
      original_filename: parsed.data.filename,
    },
  });

  return NextResponse.json(
    {
      data: {
        fileId: inserted.id,
        bucket,
        path: storagePath,
        signedUrl: signed.signedUrl,
        token: signed.token,
      },
    },
    { status: 200 },
  );
}
