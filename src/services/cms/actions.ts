"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { assertServerPermission, getCurrentUserContext, hasAnyRole } from "@/lib/permissions/rbac";
import { destroyCloudinaryAssetByUrl } from "@/lib/cloudinary/sign";
import { recordAuditLog } from "@/lib/utils/audit";
import { slugify } from "@/lib/utils/format";
import {
  authorFormSchema,
  bookFormSchema,
  bookStatusReviewSchema,
  characterFormSchema,
  homepageSectionSchema,
  reviewModerationSchema,
  roleAssignmentSchema,
  royaltyAgreementSchema,
  seriesFormSchema,
  siteSettingUpdateSchema,
  universeFormSchema,
} from "@/lib/validation/cms";
import type { ActionResult } from "@/types/domain";

function unconfiguredResult<T = undefined>(): ActionResult<T> {
  return {
    success: false,
    message:
      "Supabase is not configured yet. Copy .env.example to .env.local and run migrations to save live CMS changes.",
  };
}

export async function upsertBookAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await assertServerPermission("books:write");
  const parsed = bookFormSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    subtitle: formData.get("subtitle") || "",
    slug: formData.get("slug"),
    shortDescription: formData.get("shortDescription"),
    fullSynopsis: formData.get("fullSynopsis") || "",
    coverImageUrl: formData.get("coverImageUrl") || "",
    language: formData.get("language") || "English",
    isbn: formData.get("isbn") || "",
    edition: formData.get("edition") || "First Edition",
    publicationDate: formData.get("publicationDate") || "",
    pageCount: formData.get("pageCount") || undefined,
    universeId: formData.get("universeId") || "",
    seriesId: formData.get("seriesId") || "",
    seriesSequence: formData.get("seriesSequence") || undefined,
    primaryAuthorId: formData.get("primaryAuthorId") || "",
    priceLkr: formData.get("priceLkr"),
    priceUsd: formData.get("priceUsd"),
    isFeatured: formData.get("isFeatured") === "on",
    seoTitle: formData.get("seoTitle") || "",
    seoDescription: formData.get("seoDescription") || "",
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = {
    title: parsed.data.title,
    subtitle: parsed.data.subtitle || null,
    slug: parsed.data.slug,
    short_description: parsed.data.shortDescription,
    full_synopsis: parsed.data.fullSynopsis || null,
    cover_image_url: parsed.data.coverImageUrl || null,
    language: parsed.data.language,
    isbn: parsed.data.isbn || null,
    edition: parsed.data.edition,
    publication_date: parsed.data.publicationDate || null,
    page_count: parsed.data.pageCount ?? null,
    universe_id: parsed.data.universeId || null,
    is_featured: parsed.data.isFeatured,
    seo_title: parsed.data.seoTitle || null,
    seo_description: parsed.data.seoDescription || null,
  };

  let bookId = parsed.data.id;
  if (bookId) {
    const { data: prevBook } = await supabase
      .from("books")
      .select("cover_image_url")
      .eq("id", bookId)
      .maybeSingle();

    const { error } = await supabase.from("books").update(payload).eq("id", bookId);
    if (error) return { success: false, message: error.message };

    if (prevBook?.cover_image_url && prevBook.cover_image_url !== payload.cover_image_url) {
      await destroyCloudinaryAssetByUrl(prevBook.cover_image_url);
    }
  } else {
    const { data, error } = await supabase
      .from("books")
      .insert({ ...payload, created_by: actor.id, status: "draft" })
      .select("id")
      .single();
    if (error || !data) return { success: false, message: error?.message ?? "Failed to create book." };
    bookId = data.id;
  }

  if (parsed.data.primaryAuthorId) {
    await supabase.from("book_authors").upsert(
      {
        book_id: bookId,
        author_id: parsed.data.primaryAuthorId,
        role: "primary_author",
        display_order: 1,
      },
      { onConflict: "book_id,author_id" },
    );
  }

  // Sync book <-> series assignment cleanly
  await supabase.from("series_books").delete().eq("book_id", bookId);
  if (parsed.data.seriesId) {
    await supabase.from("series_books").insert({
      series_id: parsed.data.seriesId,
      book_id: bookId,
      sequence_number: parsed.data.seriesSequence ?? 1,
    });
  }

  // Sync book <-> genres tags cleanly
  const selectedGenreIds = Array.from(
    new Set(
      formData
        .getAll("genreIds")
        .map((v) => String(v).trim())
        .filter((v) => /^[0-9a-f-]{36}$/i.test(v)),
    ),
  );
  const adminClient = createSupabaseAdminClient();
  await adminClient.from("book_genres").delete().eq("book_id", bookId);
  if (selectedGenreIds.length > 0) {
    await adminClient.from("book_genres").insert(
      selectedGenreIds.map((genreId) => ({
        book_id: bookId,
        genre_id: genreId,
      })),
    );
  }

  // Upsert LKR & USD active prices
  for (const [currency, amount] of [
    ["LKR", parsed.data.priceLkr],
    ["USD", parsed.data.priceUsd],
  ] as const) {
    await supabase
      .from("book_prices")
      .update({ is_active: false })
      .eq("book_id", bookId)
      .eq("currency", currency)
      .eq("is_active", true);

    await supabase.from("book_prices").insert({
      book_id: bookId,
      currency,
      amount,
      is_active: true,
    });
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: parsed.data.id ? "book.updated" : "book.created",
    entityType: "books",
    entityId: bookId,
    afterState: payload,
  });

  revalidatePath("/admin/books");
  revalidatePath("/admin/dashboard");
  revalidatePath("/catalogue");
  revalidatePath("/series");
  revalidatePath("/universes");
  revalidatePath("/");
  revalidatePath(`/books/${parsed.data.slug}`);
  return {
    success: true,
    message: parsed.data.id ? "Publication updated successfully." : "Publication saved successfully.",
  };
}

export async function deleteBookAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await assertServerPermission("books:write");
  const bookId = String(formData.get("bookId") ?? "");
  if (!bookId) return { success: false, message: "Missing book ID." };

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("books")
    .select("id, title, slug, cover_image_url")
    .eq("id", bookId)
    .maybeSingle();

  if (!existing) return { success: false, message: "Publication not found." };

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("books")
    .update({ deleted_at: now, status: "archived" })
    .eq("id", bookId);

  if (error) return { success: false, message: error.message };

  if (existing.cover_image_url) {
    await destroyCloudinaryAssetByUrl(existing.cover_image_url);
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "book.deleted",
    entityType: "books",
    entityId: bookId,
    beforeState: { title: existing.title, slug: existing.slug },
  });

  revalidatePath("/admin/books");
  revalidatePath("/admin/dashboard");
  revalidatePath("/catalogue");
  revalidatePath("/");
  return { success: true, message: `"${existing.title}" has been deleted.` };
}

export async function deleteBookFileAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await assertServerPermission("books:write");
  const fileId = String(formData.get("fileId") ?? "");
  if (!fileId) return { success: false, message: "Missing file ID." };

  const admin = createSupabaseAdminClient();
  const { data: existing } = await admin
    .from("book_files")
    .select("id, book_id, file_type, storage_bucket, storage_path, original_filename")
    .eq("id", fileId)
    .maybeSingle();

  if (!existing) return { success: false, message: "Book file not found." };

  if (existing.storage_bucket && existing.storage_path) {
    await admin.storage.from(existing.storage_bucket).remove([existing.storage_path]).catch(() => {});
  }

  const { error } = await admin.from("book_files").delete().eq("id", fileId);
  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "book_file.deleted",
    entityType: "book_files",
    entityId: fileId,
    beforeState: {
      book_id: existing.book_id,
      file_type: existing.file_type,
      original_filename: existing.original_filename,
    },
  });

  revalidatePath("/admin/books");
  return { success: true, message: `Removed "${existing.original_filename}".` };
}

export async function createBookAccessCodeAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await assertServerPermission("books:write");
  const bookId = String(formData.get("bookId") ?? "").trim();
  const rawCode = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "-");
  const label = String(formData.get("label") ?? "").trim();
  const maxUsesRaw = String(formData.get("maxUses") ?? "").trim();
  const expiresAtRaw = String(formData.get("expiresAt") ?? "").trim();

  if (!bookId) {
    return { success: false, message: "Please select a book for this access code." };
  }
  if (rawCode.length < 4 || rawCode.length > 48 || !/^[A-Z0-9_-]+$/.test(rawCode)) {
    return {
      success: false,
      message: "Access code must be 4–48 characters using letters, numbers, hyphens, or underscores.",
    };
  }

  const maxUses = maxUsesRaw ? Number.parseInt(maxUsesRaw, 10) : null;
  if (maxUses !== null && (Number.isNaN(maxUses) || maxUses < 1)) {
    return { success: false, message: "Max uses must be a positive number (or leave blank for unlimited)." };
  }

  const expiresAt = expiresAtRaw ? new Date(expiresAtRaw).toISOString() : null;

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("book_access_codes")
    .insert({
      book_id: bookId,
      code: rawCode,
      label: label || null,
      max_uses: maxUses,
      expires_at: expiresAt,
      is_active: true,
      created_by: actor.id,
    })
    .select("id")
    .single();

  if (error) {
    const msg =
      error.code === "23505"
        ? `Access code "${rawCode}" already exists. Choose a different code.`
        : error.message;
    return { success: false, message: msg };
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "book_access_code.created",
    entityType: "book_access_codes",
    entityId: data?.id ?? null,
    afterState: { book_id: bookId, code: rawCode, max_uses: maxUses, expires_at: expiresAt },
  });

  revalidatePath("/admin/books");
  return { success: true, message: `Free access code "${rawCode}" created.` };
}

export async function toggleBookAccessCodeAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await assertServerPermission("books:write");
  const codeId = String(formData.get("codeId") ?? "");
  const nextActive = formData.get("isActive") === "true";
  if (!codeId) return { success: false, message: "Missing access code ID." };

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase
    .from("book_access_codes")
    .update({ is_active: nextActive })
    .eq("id", codeId);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: nextActive ? "book_access_code.activated" : "book_access_code.deactivated",
    entityType: "book_access_codes",
    entityId: codeId,
  });

  revalidatePath("/admin/books");
  return { success: true, message: nextActive ? "Access code activated." : "Access code paused." };
}

export async function deleteBookAccessCodeAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await assertServerPermission("books:write");
  const codeId = String(formData.get("codeId") ?? "");
  if (!codeId) return { success: false, message: "Missing access code ID." };

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("book_access_codes").delete().eq("id", codeId);
  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "book_access_code.deleted",
    entityType: "book_access_codes",
    entityId: codeId,
  });

  revalidatePath("/admin/books");
  return { success: true, message: "Access code deleted." };
}

export async function reviewBookStatusAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await assertServerPermission("books:approve");
  const parsed = bookStatusReviewSchema.safeParse({
    bookId: formData.get("bookId"),
    status: formData.get("status"),
    reviewNotes: formData.get("reviewNotes") || "",
  });

  if (!parsed.success) {
    return { success: false, message: "Invalid publication status transition." };
  }

  const supabase = await createSupabaseServerClient();
  const now = new Date().toISOString();
  const updates: Record<string, unknown> = {
    status: parsed.data.status,
    review_notes: parsed.data.reviewNotes || null,
  };
  if (parsed.data.status === "approved" || parsed.data.status === "published") {
    updates.approved_by = actor.id;
    updates.approved_at = now;
  }
  if (parsed.data.status === "published") {
    updates.published_at = now;
  }

  const { error } = await supabase.from("books").update(updates).eq("id", parsed.data.bookId);
  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: `book.status.${parsed.data.status}`,
    entityType: "books",
    entityId: parsed.data.bookId,
    afterState: updates,
  });

  revalidatePath("/admin/books");
  revalidatePath("/admin/dashboard");
  return { success: true, message: `Publication marked as ${parsed.data.status}.` };
}

export async function upsertAuthorAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("authors:manage");

  const parsed = authorFormSchema.safeParse({
    id: formData.get("id") || undefined,
    penName: formData.get("penName"),
    slug: formData.get("slug"),
    shortBio: formData.get("shortBio") || "",
    fullBio: formData.get("fullBio") || "",
    portraitUrl: formData.get("portraitUrl") || "",
    country: formData.get("country") || "",
    websiteUrl: formData.get("websiteUrl") || "",
    isFeatured: formData.get("isFeatured") === "on",
    isVerified: formData.get("isVerified") === "on",
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the author form fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = {
    pen_name: parsed.data.penName,
    slug: parsed.data.slug,
    short_bio: parsed.data.shortBio || null,
    full_bio: parsed.data.fullBio || null,
    portrait_url: parsed.data.portraitUrl || null,
    country: parsed.data.country || null,
    website_url: parsed.data.websiteUrl || null,
    is_featured: parsed.data.isFeatured,
    is_verified: parsed.data.isVerified,
  };

  const { data, error } = parsed.data.id
    ? await supabase.from("authors").update(payload).eq("id", parsed.data.id).select("id").single()
    : await supabase.from("authors").insert(payload).select("id").single();

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: parsed.data.id ? "author.updated" : "author.created",
    entityType: "authors",
    entityId: data?.id ?? null,
    afterState: payload,
  });

  revalidatePath("/admin/authors");
  revalidatePath("/authors");
  revalidatePath("/");
  return { success: true, message: "Author profile saved." };
}

export async function upsertCharacterAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("characters:manage");

  const parsed = characterFormSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    universeId: formData.get("universeId") || "",
    bookId: formData.get("bookId") || "",
    portraitUrl: formData.get("portraitUrl") || "",
    shortDescription: formData.get("shortDescription") || "",
    biography: formData.get("biography") || "",
    role: formData.get("role") || "supporting",
    zodiacSign: formData.get("zodiacSign") || "",
    element: formData.get("element") || "",
    powers: formData.get("powers") || "",
    personality: formData.get("personality") || "",
    isSpoiler: formData.get("isSpoiler") === "on",
    displayOrder: formData.get("displayOrder") || 0,
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the character details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    universe_id: parsed.data.universeId || null,
    portrait_url: parsed.data.portraitUrl || null,
    short_description: parsed.data.shortDescription || null,
    biography: parsed.data.biography || null,
    role: parsed.data.role,
    zodiac_sign: parsed.data.zodiacSign || null,
    element: parsed.data.element || null,
    powers: parsed.data.powers || null,
    personality: parsed.data.personality || null,
    is_spoiler: parsed.data.isSpoiler,
    display_order: parsed.data.displayOrder,
  };

  const { data, error } = parsed.data.id
    ? await supabase
        .from("characters")
        .update(payload)
        .eq("id", parsed.data.id)
        .select("id")
        .single()
    : await supabase
        .from("characters")
        .insert({ ...payload, created_by: actor.id })
        .select("id")
        .single();

  if (error || !data) return { success: false, message: error?.message ?? "Save failed." };

  if (parsed.data.bookId) {
    await supabase.from("character_books").upsert({
      character_id: data.id,
      book_id: parsed.data.bookId,
      role_in_book: parsed.data.role,
      display_order: parsed.data.displayOrder,
    });
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: parsed.data.id ? "character.updated" : "character.created",
    entityType: "characters",
    entityId: data.id,
    afterState: payload,
  });

  revalidatePath("/admin/characters");
  return { success: true, message: "Character saved." };
}

export async function upsertUniverseAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("taxonomy:manage");

  const parsed = universeFormSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    tagline: formData.get("tagline") || "",
    description: formData.get("description") || "",
    bannerUrl: formData.get("bannerUrl") || "",
    isFeatured: formData.get("isFeatured") === "on",
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the universe fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    tagline: parsed.data.tagline || null,
    description: parsed.data.description || null,
    banner_url: parsed.data.bannerUrl || null,
    is_featured: parsed.data.isFeatured,
  };

  let prevBannerUrl: string | null = null;
  if (parsed.data.id) {
    const { data: prevUni } = await supabase
      .from("universes")
      .select("banner_url")
      .eq("id", parsed.data.id)
      .maybeSingle();
    prevBannerUrl = prevUni?.banner_url ?? null;
  }

  const { data, error } = parsed.data.id
    ? await supabase
        .from("universes")
        .update(payload)
        .eq("id", parsed.data.id)
        .select("id")
        .single()
    : await supabase
        .from("universes")
        .insert({ ...payload, created_by: actor.id })
        .select("id")
        .single();

  if (error) return { success: false, message: error.message };

  if (prevBannerUrl && prevBannerUrl !== payload.banner_url) {
    await destroyCloudinaryAssetByUrl(prevBannerUrl);
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: parsed.data.id ? "universe.updated" : "universe.created",
    entityType: "universes",
    entityId: data?.id ?? null,
    afterState: payload,
  });

  revalidatePath("/admin/universes");
  revalidatePath("/universes");
  revalidatePath("/");
  return {
    success: true,
    message: parsed.data.id ? "Fictional universe updated." : "Fictional universe saved.",
  };
}

export async function deleteUniverseAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("taxonomy:manage");

  const universeId = String(formData.get("universeId") ?? "");
  if (!universeId) return { success: false, message: "Missing universe ID." };

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("universes")
    .select("id, name, slug, banner_url")
    .eq("id", universeId)
    .maybeSingle();

  if (!existing) return { success: false, message: "Universe not found." };

  // Detach books and series linked to this universe so they cleanly become Standalone
  await Promise.all([
    supabase.from("books").update({ universe_id: null }).eq("universe_id", universeId),
    supabase.from("series").update({ universe_id: null }).eq("universe_id", universeId),
  ]);

  const { error } = await supabase
    .from("universes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", universeId);

  if (error) return { success: false, message: error.message };

  if (existing.banner_url) {
    await destroyCloudinaryAssetByUrl(existing.banner_url);
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "universe.deleted",
    entityType: "universes",
    entityId: universeId,
    beforeState: { name: existing.name, slug: existing.slug },
  });

  revalidatePath("/admin/universes");
  revalidatePath("/universes");
  revalidatePath("/admin/series");
  revalidatePath("/admin/books");
  revalidatePath("/");
  return { success: true, message: `"${existing.name}" has been deleted.` };
}

export async function upsertSeriesAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("taxonomy:manage");

  const parsed = seriesFormSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug"),
    universeId: formData.get("universeId") || "",
    description: formData.get("description") || "",
    isFeatured: formData.get("isFeatured") === "on",
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the series fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    universe_id: parsed.data.universeId || null,
    description: parsed.data.description || null,
    is_featured: parsed.data.isFeatured,
  };

  const { data, error } = parsed.data.id
    ? await supabase.from("series").update(payload).eq("id", parsed.data.id).select("id").single()
    : await supabase
        .from("series")
        .insert({ ...payload, created_by: actor.id })
        .select("id")
        .single();

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: parsed.data.id ? "series.updated" : "series.created",
    entityType: "series",
    entityId: data?.id ?? null,
    afterState: payload,
  });

  revalidatePath("/admin/series");
  revalidatePath("/series");
  revalidatePath("/");
  return {
    success: true,
    message: parsed.data.id ? "Book series updated." : "Book series saved.",
  };
}

export async function deleteSeriesAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("taxonomy:manage");

  const seriesId = String(formData.get("seriesId") ?? "");
  if (!seriesId) return { success: false, message: "Missing series ID." };

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("series")
    .select("id, name, slug")
    .eq("id", seriesId)
    .maybeSingle();

  if (!existing) return { success: false, message: "Series not found." };

  const { error } = await supabase
    .from("series")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", seriesId);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "series.deleted",
    entityType: "series",
    entityId: seriesId,
    beforeState: { name: existing.name, slug: existing.slug },
  });

  revalidatePath("/admin/series");
  revalidatePath("/series");
  revalidatePath("/");
  return { success: true, message: `"${existing.name}" has been deleted.` };
}

/**
 * Quick inline Universe creation usable by both Admins and Authors
 * directly inside book creation/editing forms.
 */
export async function quickCreateUniverseAction(input: {
  name: string;
  slug: string;
  tagline?: string;
  description?: string;
}): Promise<ActionResult<{ id: string; label: string }>> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await getCurrentUserContext();
  if (!actor || !hasAnyRole(actor, ["author", "publishing_admin", "super_admin"])) {
    return { success: false, message: "Author or Admin access required." };
  }

  const parsed = universeFormSchema.safeParse({
    name: input.name,
    slug: input.slug,
    tagline: input.tagline ?? "",
    description: input.description ?? "",
    bannerUrl: "",
    isFeatured: false,
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please provide a valid universe name and slug.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("universes")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      tagline: parsed.data.tagline || null,
      description: parsed.data.description || null,
      is_featured: false,
      created_by: actor.id,
    })
    .select("id, name")
    .single();

  if (error || !data) {
    return {
      success: false,
      message:
        error?.code === "23505"
          ? "A universe with that slug already exists."
          : (error?.message ?? "Failed to create universe."),
    };
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "universe.created",
    entityType: "universes",
    entityId: data.id,
    afterState: { name: data.name, slug: parsed.data.slug },
  });

  revalidatePath("/admin/universes");
  revalidatePath("/admin/books");
  revalidatePath("/author/books/new");
  revalidatePath("/universes");
  return {
    success: true,
    message: `Universe "${data.name}" created and selected.`,
    data: { id: data.id, label: data.name },
  };
}

/**
 * Quick inline Series creation usable by both Admins and Authors
 * directly inside book creation/editing forms.
 */
export async function quickCreateSeriesAction(input: {
  name: string;
  slug: string;
  universeId?: string;
  description?: string;
}): Promise<ActionResult<{ id: string; label: string }>> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();

  const actor = await getCurrentUserContext();
  if (!actor || !hasAnyRole(actor, ["author", "publishing_admin", "super_admin"])) {
    return { success: false, message: "Author or Admin access required." };
  }

  const parsed = seriesFormSchema.safeParse({
    name: input.name,
    slug: input.slug,
    universeId: input.universeId ?? "",
    description: input.description ?? "",
    isFeatured: false,
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please provide a valid series name and slug.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("series")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      universe_id: parsed.data.universeId || null,
      description: parsed.data.description || null,
      is_featured: false,
      created_by: actor.id,
    })
    .select("id, name")
    .single();

  if (error || !data) {
    return {
      success: false,
      message:
        error?.code === "23505"
          ? "A book series with that slug already exists."
          : (error?.message ?? "Failed to create book series."),
    };
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "series.created",
    entityType: "series",
    entityId: data.id,
    afterState: { name: data.name, slug: parsed.data.slug, universe_id: parsed.data.universeId || null },
  });

  revalidatePath("/admin/series");
  revalidatePath("/admin/books");
  revalidatePath("/author/books/new");
  revalidatePath("/series");
  revalidatePath("/universes");
  return {
    success: true,
    message: `Book series "${data.name}" created and selected.`,
    data: { id: data.id, label: data.name },
  };
}

export async function quickCreateGenreAction(nameInput: string): Promise<
  ActionResult<{ id: string; name: string; slug: string }>
> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("books:write");

  const name = nameInput.trim();
  const slug = slugify(name);
  if (name.length < 2 || name.length > 60 || !slug) {
    return { success: false, message: "Enter a genre name (2–60 characters)." };
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("genres")
    .insert({ name, slug, display_order: 50 })
    .select("id, name, slug")
    .single();

  if (error || !data) {
    return {
      success: false,
      message:
        error?.code === "23505"
          ? `Genre "${name}" already exists.`
          : (error?.message ?? "Failed to create genre."),
    };
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "genre.created",
    entityType: "genres",
    entityId: data.id,
    afterState: { name: data.name, slug: data.slug },
  });

  revalidatePath("/admin/books");
  revalidatePath("/catalogue");
  revalidatePath("/");
  return {
    success: true,
    message: `Genre "${data.name}" created and tagged.`,
    data: data as { id: string; name: string; slug: string },
  };
}

export async function moderateReviewAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("reviews:moderate");

  const parsed = reviewModerationSchema.safeParse({
    reviewId: formData.get("reviewId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { success: false, message: "Invalid moderation action." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("reviews")
    .update({
      status: parsed.data.status,
      moderated_by: actor.id,
      moderated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.reviewId);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: `review.${parsed.data.status}`,
    entityType: "reviews",
    entityId: parsed.data.reviewId,
  });

  revalidatePath("/admin/reviews");
  return { success: true, message: `Review marked as ${parsed.data.status}.` };
}

export async function createRoyaltyAgreementAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("royalties:manage");

  const parsed = royaltyAgreementSchema.safeParse({
    bookId: formData.get("bookId"),
    authorId: formData.get("authorId"),
    contractReference: formData.get("contractReference"),
    platformSharePct: formData.get("platformSharePct"),
    authorPoolSharePct: formData.get("authorPoolSharePct"),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid royalty agreement details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("royalty_agreements")
    .insert({
      book_id: parsed.data.bookId,
      author_id: parsed.data.authorId,
      contract_reference: parsed.data.contractReference,
      platform_share_pct: parsed.data.platformSharePct,
      author_pool_share_pct: parsed.data.authorPoolSharePct,
      status: "draft",
      approved_by: actor.id,
    })
    .select("id")
    .single();

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "royalty_agreement.created",
    entityType: "royalty_agreements",
    entityId: data?.id ?? null,
    afterState: parsed.data,
  });

  revalidatePath("/admin/royalties");
  return {
    success: true,
    message: "Draft royalty agreement created. Validate 100% author pool before activation.",
  };
}

export async function updateHomepageSectionAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("cms:homepage");

  const parsed = homepageSectionSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title"),
    subtitle: formData.get("subtitle") || "",
    displayOrder: formData.get("displayOrder"),
    isEnabled: formData.get("isEnabled") === "on",
  });

  if (!parsed.success) return { success: false, message: "Invalid homepage section settings." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("homepage_sections")
    .update({
      title: parsed.data.title,
      subtitle: parsed.data.subtitle || null,
      display_order: parsed.data.displayOrder,
      is_enabled: parsed.data.isEnabled,
      updated_by: actor.id,
    })
    .eq("id", parsed.data.id);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "homepage_section.updated",
    entityType: "homepage_sections",
    entityId: parsed.data.id,
    afterState: parsed.data,
  });

  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { success: true, message: "Homepage section updated." };
}

export async function toggleFeaturedEntityAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("cms:homepage");

  const entityType = String(formData.get("entityType") ?? "");
  const entityId = String(formData.get("entityId") ?? "");
  const isFeatured = formData.get("isFeatured") === "true";

  const allowedTables = ["books", "universes", "series", "authors"] as const;
  type AllowedTable = (typeof allowedTables)[number];
  if (!allowedTables.includes(entityType as AllowedTable) || !entityId) {
    return { success: false, message: "Invalid featured curation request." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from(entityType as AllowedTable)
    .update({ is_featured: isFeatured })
    .eq("id", entityId);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: `${entityType}.featured.${isFeatured ? "enabled" : "disabled"}`,
    entityType,
    entityId,
    afterState: { is_featured: isFeatured },
  });

  revalidatePath("/admin/settings");
  revalidatePath("/");
  revalidatePath("/catalogue");
  revalidatePath("/universes");
  revalidatePath("/series");
  revalidatePath("/authors");
  return {
    success: true,
    message: isFeatured
      ? "Added to homepage featured section."
      : "Removed from homepage featured section.",
  };
}

export async function updateSiteSettingAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("settings:manage");

  const parsed = siteSettingUpdateSchema.safeParse({
    key: formData.get("key"),
    valueJson: formData.get("valueJson"),
  });
  if (!parsed.success) return { success: false, message: "Invalid setting payload." };

  let parsedValue: unknown;
  try {
    parsedValue = JSON.parse(parsed.data.valueJson);
  } catch {
    return { success: false, message: "Setting value must be valid JSON." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("site_settings")
    .update({ value: parsedValue, updated_by: actor.id })
    .eq("key", parsed.data.key);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "site_setting.updated",
    entityType: "site_settings",
    afterState: { key: parsed.data.key, value: parsedValue },
  });

  revalidatePath("/admin/settings");
  return { success: true, message: `Updated setting ${parsed.data.key}.` };
}

export async function manageUserRoleAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("users:manage_roles");

  const parsed = roleAssignmentSchema.safeParse({
    userId: formData.get("userId"),
    roleSlug: formData.get("roleSlug"),
    operation: formData.get("operation"),
  });
  if (!parsed.success) return { success: false, message: "Invalid role assignment request." };

  const supabase = await createSupabaseServerClient();
  const { data: roleRow } = await supabase
    .from("roles")
    .select("id")
    .eq("slug", parsed.data.roleSlug)
    .single();

  if (!roleRow) return { success: false, message: "Role not found." };

  if (parsed.data.operation === "assign") {
    const { error } = await supabase
      .from("user_roles")
      .upsert(
        { user_id: parsed.data.userId, role_id: roleRow.id, assigned_by: actor.id },
        { onConflict: "user_id,role_id" },
      );
    if (error) return { success: false, message: error.message };

    // Auto-provision or activate linked public.authors profile when assigning 'author' role
    if (parsed.data.roleSlug === "author") {
      const admin = createSupabaseAdminClient();
      const { data: existingAuthor } = await admin
        .from("authors")
        .select("id")
        .eq("profile_id", parsed.data.userId)
        .maybeSingle();

      if (existingAuthor) {
        await admin
          .from("authors")
          .update({ status: "active", deleted_at: null })
          .eq("id", existingAuthor.id);
      } else {
        const { data: prof } = await admin
          .from("profiles")
          .select("full_name, display_name, email, avatar_url")
          .eq("id", parsed.data.userId)
          .maybeSingle();

        const penName =
          prof?.display_name || prof?.full_name || prof?.email?.split("@")[0] || "Yuverse Author";
        let slug = slugify(penName) || `author-${parsed.data.userId.slice(0, 8)}`;
        const { data: clash } = await admin.from("authors").select("id").eq("slug", slug).maybeSingle();
        if (clash) slug = `${slug}-${parsed.data.userId.slice(0, 6)}`;

        await admin.from("authors").insert({
          profile_id: parsed.data.userId,
          pen_name: penName,
          slug,
          portrait_url: prof?.avatar_url ?? null,
          status: "active",
          is_verified: true,
        });
      }
    }
  } else {
    if (parsed.data.roleSlug === "super_admin") {
      const { count } = await supabase
        .from("user_roles")
        .select("id", { count: "exact", head: true })
        .eq("role_id", roleRow.id);
      if ((count ?? 0) <= 1) {
        return { success: false, message: "Cannot revoke the last remaining Super Admin." };
      }
    }
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", parsed.data.userId)
      .eq("role_id", roleRow.id);
    if (error) return { success: false, message: error.message };
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: `user_role.${parsed.data.operation}`,
    entityType: "user_roles",
    entityId: parsed.data.userId,
    afterState: parsed.data,
  });

  revalidatePath("/admin/roles");
  revalidatePath("/admin/authors");
  return { success: true, message: "User role updated." };
}

export async function reviewAuthorRequestAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("authors:manage");

  const authorId = String(formData.get("authorId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!authorId || (decision !== "approve" && decision !== "decline")) {
    return { success: false, message: "Invalid author request decision." };
  }

  const admin = createSupabaseAdminClient();
  const { data: authorRow } = await admin
    .from("authors")
    .select("id, profile_id, pen_name, social_links")
    .eq("id", authorId)
    .maybeSingle();

  if (!authorRow) return { success: false, message: "Author request not found." };

  const prevLinks = (authorRow.social_links ?? {}) as Record<string, unknown>;

  if (decision === "approve") {
    await admin
      .from("authors")
      .update({
        status: "active",
        is_verified: true,
        social_links: {
          ...prevLinks,
          author_request_status: "approved",
          reviewed_at: new Date().toISOString(),
        },
      })
      .eq("id", authorId);

    if (authorRow.profile_id) {
      const { data: roleRow } = await admin
        .from("roles")
        .select("id")
        .eq("slug", "author")
        .maybeSingle();

      if (roleRow) {
        await admin
          .from("user_roles")
          .upsert(
            { user_id: authorRow.profile_id, role_id: roleRow.id, assigned_by: actor.id },
            { onConflict: "user_id,role_id" },
          );
      }
    }
  } else {
    await admin
      .from("authors")
      .update({
        status: "inactive",
        social_links: {
          ...prevLinks,
          author_request_status: "declined",
          reviewed_at: new Date().toISOString(),
        },
      })
      .eq("id", authorId);
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: `author_request.${decision}d`,
    entityType: "authors",
    entityId: authorId,
    afterState: { pen_name: authorRow.pen_name, decision },
  });

  revalidatePath("/admin/authors");
  revalidatePath("/admin/roles");
  revalidatePath("/authors");
  return {
    success: true,
    message:
      decision === "approve"
        ? `Approved "${authorRow.pen_name}" as an active Yuverse Author!`
        : `Declined author request for "${authorRow.pen_name}".`,
  };
}

export async function updateContactMessageStatusAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("reviews:moderate");

  const messageId = String(formData.get("messageId") ?? "");
  const status = String(formData.get("status") ?? "");
  const allowed = ["new", "read", "replied", "archived"] as const;
  if (!messageId || !allowed.includes(status as (typeof allowed)[number])) {
    return { success: false, message: "Invalid message status." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("contact_messages")
    .update({ status })
    .eq("id", messageId);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: `contact_message.${status}`,
    entityType: "contact_messages",
    entityId: messageId,
  });

  revalidatePath("/admin/inbox");
  return { success: true, message: `Message marked as ${status}.` };
}

export async function deleteContactMessageAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return unconfiguredResult();
  const actor = await assertServerPermission("reviews:moderate");

  const messageId = String(formData.get("messageId") ?? "");
  if (!messageId) return { success: false, message: "Missing message ID." };

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("contact_messages").delete().eq("id", messageId);
  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "contact_message.deleted",
    entityType: "contact_messages",
    entityId: messageId,
  });

  revalidatePath("/admin/inbox");
  return { success: true, message: "Message deleted from inbox." };
}
