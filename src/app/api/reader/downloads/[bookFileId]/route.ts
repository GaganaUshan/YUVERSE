import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { checkRateLimit } from "@/lib/utils/rate-limit";

const uuidSchema = z.string().uuid();

/**
 * Issues a short-lived (60-second) signed download URL from private Supabase Storage
 * ONLY after verifying that the authenticated reader holds an ACTIVE entitlement
 * for the requested book's approved full PDF or EPUB file.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ bookFileId: string }> },
) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json(
      { error: { code: "NOT_CONFIGURED", message: "Supabase storage is not configured." } },
      { status: 503 },
    );
  }

  const user = await getCurrentUserContext();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required to download books." } },
      { status: 401 },
    );
  }

  const rate = checkRateLimit(`download:${user.id}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Download limit reached. Please wait a few minutes." } },
      { status: 429 },
    );
  }

  const { bookFileId } = await context.params;
  if (!uuidSchema.safeParse(bookFileId).success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid file identifier." } },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: file } = await admin
    .from("book_files")
    .select("id, book_id, file_type, storage_bucket, storage_path, original_filename, approval_status")
    .eq("id", bookFileId)
    .eq("is_current", true)
    .maybeSingle();

  if (
    !file ||
    file.approval_status !== "approved" ||
    !["full_pdf", "full_epub"].includes(file.file_type)
  ) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Downloadable file not found." } },
      { status: 404 },
    );
  }

  // Mandatory active entitlement check
  const { data: entitlement } = await admin
    .from("entitlements")
    .select("id")
    .eq("reader_id", user.id)
    .eq("book_id", file.book_id)
    .eq("status", "active")
    .maybeSingle();

  if (!entitlement) {
    return NextResponse.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "You do not hold an active purchase entitlement for this publication.",
        },
      },
      { status: 403 },
    );
  }

  // Generate 60-second signed URL from private bucket
  const { data: signed, error: signErr } = await admin.storage
    .from(file.storage_bucket)
    .createSignedUrl(file.storage_path, 60, {
      download: file.original_filename,
    });

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not generate secure download link." } },
      { status: 500 },
    );
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 32);

  await admin.from("downloads").insert({
    reader_id: user.id,
    book_id: file.book_id,
    book_file_id: file.id,
    entitlement_id: entitlement.id,
    ip_hash: ipHash,
    user_agent: request.headers.get("user-agent")?.slice(0, 240) ?? null,
  });

  return NextResponse.json(
    {
      data: {
        signedUrl: signed.signedUrl,
        filename: file.original_filename,
        expiresInSeconds: 60,
      },
    },
    { status: 200 },
  );
}
