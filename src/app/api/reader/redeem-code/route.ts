import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { recordAuditLog } from "@/lib/utils/audit";

const redeemSchema = z.object({
  code: z.string().trim().min(3, "Enter a valid access code.").max(64),
  bookId: z.string().uuid().optional(),
});

/**
 * Redeems an admin-issued free access code for an authenticated reader,
 * granting an active entitlement to read the full book online and download
 * PDF/EPUB editions without payment.
 */
export async function POST(request: NextRequest) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json(
      { error: { code: "NOT_CONFIGURED", message: "Supabase is not configured." } },
      { status: 503 },
    );
  }

  const user = await getCurrentUserContext();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Please sign in to redeem an access code." } },
      { status: 401 },
    );
  }

  // Prevent brute-force guessing of access codes (max 10 attempts per 10 minutes per user)
  const rl = checkRateLimit(`redeem-code:${user.id}`, 10, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many attempts. Please wait a few minutes." } },
      { status: 429 },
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

  const parsed = redeemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please enter a valid access code." } },
      { status: 400 },
    );
  }

  const normalizedCode = parsed.data.code.trim().toUpperCase();
  const admin = createSupabaseAdminClient();

  const { data: codeRow, error: lookupErr } = await admin
    .from("book_access_codes")
    .select("id, book_id, code, max_uses, used_count, expires_at, is_active, books(id, title, slug)")
    .ilike("code", normalizedCode)
    .maybeSingle();

  if (lookupErr) {
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message:
            "Access code system is not initialized yet. Please run migration 0011_book_access_codes.sql in Supabase.",
        },
      },
      { status: 500 },
    );
  }

  if (!codeRow || !codeRow.is_active) {
    return NextResponse.json(
      { error: { code: "INVALID_CODE", message: "This access code is invalid or no longer active." } },
      { status: 404 },
    );
  }

  if (parsed.data.bookId && codeRow.book_id !== parsed.data.bookId) {
    return NextResponse.json(
      { error: { code: "WRONG_BOOK", message: "This access code belongs to a different book." } },
      { status: 400 },
    );
  }

  if (codeRow.expires_at && new Date(codeRow.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: { code: "EXPIRED_CODE", message: "This access code has expired." } },
      { status: 400 },
    );
  }

  if (codeRow.max_uses !== null && codeRow.used_count >= codeRow.max_uses) {
    return NextResponse.json(
      { error: { code: "CODE_EXHAUSTED", message: "This access code has reached its redemption limit." } },
      { status: 400 },
    );
  }

  type JoinedBook = { id: string; title: string; slug: string } | null;
  const book = (codeRow.books as unknown as JoinedBook) ?? null;
  if (!book) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Associated book was not found." } },
      { status: 404 },
    );
  }

  // Check if user already has an active entitlement for this book
  const { data: existingEnt } = await admin
    .from("entitlements")
    .select("id")
    .eq("reader_id", user.id)
    .eq("book_id", codeRow.book_id)
    .eq("status", "active")
    .maybeSingle();

  if (existingEnt) {
    return NextResponse.json(
      {
        data: {
          alreadyUnlocked: true,
          bookId: book.id,
          bookTitle: book.title,
          bookSlug: book.slug,
          message: `You already have full access to "${book.title}".`,
        },
      },
      { status: 200 },
    );
  }

  // Record redemption (unique per code_id + user_id)
  const { error: redeemErr } = await admin.from("book_access_code_redemptions").insert({
    code_id: codeRow.id,
    user_id: user.id,
    book_id: codeRow.book_id,
  });

  if (redeemErr && redeemErr.code !== "23505") {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: redeemErr.message } },
      { status: 500 },
    );
  }

  // Increment usage count
  await admin
    .from("book_access_codes")
    .update({ used_count: codeRow.used_count + 1 })
    .eq("id", codeRow.id);

  // Grant active entitlement without payment
  const { error: entErr } = await admin.from("entitlements").upsert(
    {
      reader_id: user.id,
      book_id: codeRow.book_id,
      status: "active",
      granted_at: new Date().toISOString(),
      revoked_at: null,
      revocation_reason: null,
    },
    { onConflict: "reader_id,book_id" },
  );

  if (entErr) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: entErr.message } },
      { status: 500 },
    );
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.roles[0] ?? "reader",
    action: "book_access_code.redeemed",
    entityType: "book_access_codes",
    entityId: codeRow.id,
    afterState: { code: codeRow.code, book_id: codeRow.book_id },
  });

  return NextResponse.json(
    {
      data: {
        alreadyUnlocked: false,
        bookId: book.id,
        bookTitle: book.title,
        bookSlug: book.slug,
        message: `"${book.title}" has been unlocked in your Library!`,
      },
    },
    { status: 200 },
  );
}
