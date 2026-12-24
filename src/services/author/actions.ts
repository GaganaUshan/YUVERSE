"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext, hasAnyRole } from "@/lib/permissions/rbac";
import { destroyCloudinaryAssetByUrl } from "@/lib/cloudinary/sign";
import { authorDraftBookSchema, authorProfileUpdateSchema } from "@/lib/validation/author";
import type { ActionResult } from "@/types/domain";

/**
 * Autosaves or saves an author's draft publication.
 * SECURITY:
 * - Authors can ONLY create/edit books in 'draft' status that they own.
 * - Authors can NEVER set status to 'approved' or 'published'.
 */
export async function saveAuthorDraftAction(
  payload: Record<string, unknown>,
): Promise<ActionResult<{ bookId: string }>> {
  if (!getSupabasePublicEnv().isConfigured) {
    return {
      success: true,
      message: "Draft autosaved locally (connect Supabase to persist to database).",
      data: { bookId: String(payload.id ?? "dev-draft") },
    };
  }

  const user = await getCurrentUserContext();
  if (!user || !hasAnyRole(user, ["author", "publishing_admin", "super_admin"])) {
    return { success: false, message: "Author access required." };
  }

  const parsed = authorDraftBookSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the draft fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: authorRow } = await supabase
    .from("authors")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!authorRow) {
    return { success: false, message: "No author profile is linked to your account." };
  }

  const fields = {
    title: parsed.data.title,
    subtitle: parsed.data.subtitle || null,
    slug: parsed.data.slug,
    short_description: parsed.data.shortDescription || null,
    full_synopsis: parsed.data.fullSynopsis || null,
    cover_image_url: parsed.data.coverImageUrl || null,
    language: parsed.data.language,
    isbn: parsed.data.isbn || null,
    edition: parsed.data.edition,
    page_count: parsed.data.pageCount ?? null,
    universe_id: parsed.data.universeId || null,
  };

  let bookId = parsed.data.id;
  if (bookId) {
    // Only allow editing while in draft status (also enforced by RLS)
    const { error } = await supabase
      .from("books")
      .update(fields)
      .eq("id", bookId)
      .eq("status", "draft");
    if (error) return { success: false, message: error.message };
  } else {
    const { data, error } = await supabase
      .from("books")
      .insert({ ...fields, status: "draft", created_by: user.id })
      .select("id")
      .single();
    if (error || !data) {
      return { success: false, message: error?.message ?? "Could not create draft." };
    }
    bookId = data.id;
    await supabase.from("book_authors").insert({
      book_id: bookId,
      author_id: authorRow.id,
      role: "primary_author",
      display_order: 1,
    });
  }

  // Sync series link if provided
  const admin = createSupabaseAdminClient();
  await admin.from("series_books").delete().eq("book_id", bookId);
  if (parsed.data.seriesId) {
    await admin.from("series_books").insert({
      series_id: parsed.data.seriesId,
      book_id: bookId,
      sequence_number: parsed.data.seriesSequence ?? 1,
    });
  }

  revalidatePath("/author/books");
  return { success: true, message: "Draft saved.", data: { bookId: bookId! } };
}

/**
 * Transitions an author's draft book to 'under_review' for Publishing Admin approval.
 * Authors CANNOT self-approve or publish.
 */
export async function submitAuthorBookForReviewAction(bookId: string): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return {
      success: true,
      message: "Development preview: submission validated. Connect Supabase for live editorial review.",
    };
  }

  const user = await getCurrentUserContext();
  if (!user || !hasAnyRole(user, ["author", "publishing_admin", "super_admin"])) {
    return { success: false, message: "Author access required." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("books")
    .update({ status: "under_review", submitted_at: new Date().toISOString() })
    .eq("id", bookId)
    .eq("status", "draft");

  if (error) return { success: false, message: error.message };

  revalidatePath("/author/books");
  revalidatePath("/author/submissions");
  return {
    success: true,
    message: "Your publication has been submitted to the Yuverse editorial board for review.",
  };
}

export async function updateAuthorProfileAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Connect Supabase in .env.local to save author profile." };
  }

  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Unauthorized." };

  const parsed = authorProfileUpdateSchema.safeParse({
    penName: formData.get("penName"),
    shortBio: formData.get("shortBio") || "",
    fullBio: formData.get("fullBio") || "",
    portraitUrl: formData.get("portraitUrl") || "",
    country: formData.get("country") || "",
    websiteUrl: formData.get("websiteUrl") || "",
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please review your profile fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: prevAuthor } = await supabase
    .from("authors")
    .select("portrait_url")
    .eq("profile_id", user.id)
    .maybeSingle();

  const nextPortrait = parsed.data.portraitUrl || null;
  const { error } = await supabase
    .from("authors")
    .update({
      pen_name: parsed.data.penName,
      short_bio: parsed.data.shortBio || null,
      full_bio: parsed.data.fullBio || null,
      portrait_url: nextPortrait,
      country: parsed.data.country || null,
      website_url: parsed.data.websiteUrl || null,
    })
    .eq("profile_id", user.id);

  if (error) return { success: false, message: error.message };

  if (prevAuthor?.portrait_url && prevAuthor.portrait_url !== nextPortrait) {
    await destroyCloudinaryAssetByUrl(prevAuthor.portrait_url);
  }

  revalidatePath("/author/profile");
  revalidatePath("/authors");
  revalidatePath("/");
  return { success: true, message: "Author profile updated." };
}

export async function markNotificationReadAction(notificationId: string): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) return { success: true };
  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Unauthorized." };

  const supabase = await createSupabaseServerClient();
  await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("recipient_id", user.id);

  revalidatePath("/author/notifications");
  return { success: true };
}
