"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext, hasRole } from "@/lib/permissions/rbac";
import { destroyCloudinaryAssetByUrl } from "@/lib/cloudinary/sign";
import { recordAuditLog } from "@/lib/utils/audit";
import { slugify } from "@/lib/utils/format";
import {
  authorRequestSchema,
  createBookmarkSchema,
  deleteBookmarkSchema,
  readerProfileSchema,
  readerSettingsSchema,
  submitReviewSchema,
} from "@/lib/validation/reader";
import type { ActionResult } from "@/types/domain";

export async function createBookmarkAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Connect Supabase in .env.local to save bookmarks." };
  }
  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Please sign in to save bookmarks." };

  const parsed = createBookmarkSchema.safeParse({
    bookId: formData.get("bookId"),
    chapterNumber: formData.get("chapterNumber"),
    positionMarker: formData.get("positionMarker") || "",
    note: formData.get("note") || "",
  });

  if (!parsed.success) {
    return { success: false, message: "Invalid bookmark details." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("bookmarks").insert({
    reader_id: user.id,
    book_id: parsed.data.bookId,
    chapter_number: parsed.data.chapterNumber,
    position_marker: parsed.data.positionMarker || null,
    note: parsed.data.note || null,
  });

  if (error) return { success: false, message: error.message };

  revalidatePath("/reader/bookmarks");
  return { success: true, message: "Bookmark saved." };
}

export async function deleteBookmarkAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Supabase not configured." };
  }
  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Unauthorized." };

  const parsed = deleteBookmarkSchema.safeParse({ bookmarkId: formData.get("bookmarkId") });
  if (!parsed.success) return { success: false, message: "Invalid bookmark ID." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("id", parsed.data.bookmarkId)
    .eq("reader_id", user.id);

  if (error) return { success: false, message: error.message };

  revalidatePath("/reader/bookmarks");
  return { success: true, message: "Bookmark removed." };
}

export async function toggleWishlistAction(
  bookId: string,
): Promise<ActionResult<{ saved: boolean }>> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Connect Supabase to save your wishlist." };
  }
  const user = await getCurrentUserContext();
  if (!user) {
    return { success: false, message: "Please sign in to save books to your wishlist." };
  }
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) {
    return { success: false, message: "Invalid book ID." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("reader_id", user.id)
    .eq("book_id", bookId)
    .eq("position_marker", "wishlist")
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", existing.id)
      .eq("reader_id", user.id);
    if (error) return { success: false, message: error.message };

    revalidatePath("/reader/wishlist");
    revalidatePath("/reader/library");
    return {
      success: true,
      message: "Removed from your Saved Wishlist.",
      data: { saved: false },
    };
  }

  const { error } = await supabase.from("bookmarks").insert({
    reader_id: user.id,
    book_id: bookId,
    chapter_number: 1,
    position_marker: "wishlist",
    note: "Saved to Wishlist",
  });
  if (error) return { success: false, message: error.message };

  revalidatePath("/reader/wishlist");
  revalidatePath("/reader/library");
  return {
    success: true,
    message: "Saved to your Wishlist in the Reader Portal.",
    data: { saved: true },
  };
}

export async function updateReaderProfileAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Connect Supabase in .env.local to save profile changes." };
  }
  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Please sign in first." };

  const parsed = readerProfileSchema.safeParse({
    fullName: formData.get("fullName"),
    displayName: formData.get("displayName"),
    avatarUrl: formData.get("avatarUrl") || "",
    bio: formData.get("bio") || "",
    preferredCurrency: formData.get("preferredCurrency") || "LKR",
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please review your profile fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const prevAvatar = user.profile?.avatar_url ?? null;
  const nextAvatar = parsed.data.avatarUrl || null;

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      display_name: parsed.data.displayName,
      avatar_url: nextAvatar,
      bio: parsed.data.bio || null,
      preferred_currency: parsed.data.preferredCurrency,
    })
    .eq("id", user.id);

  if (error) return { success: false, message: error.message };

  if (prevAvatar && prevAvatar !== nextAvatar) {
    await destroyCloudinaryAssetByUrl(prevAvatar);
  }

  // Keep linked author portrait in sync when reader updates their profile photo
  const admin = createSupabaseAdminClient();
  await admin
    .from("authors")
    .update({ portrait_url: nextAvatar })
    .eq("profile_id", user.id);

  revalidatePath("/reader/profile");
  revalidatePath("/reader/dashboard");
  revalidatePath("/authors");
  revalidatePath("/");
  return { success: true, message: "Profile updated successfully." };
}

export async function requestAuthorAccountAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Connect Supabase to submit an author request." };
  }

  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Please sign in first." };

  if (hasRole(user, "author")) {
    return { success: true, message: "Your account already has Author Studio access!" };
  }

  const parsed = authorRequestSchema.safeParse({
    penName: formData.get("penName"),
    country: formData.get("country") || "",
    shortBio: formData.get("shortBio"),
    pitch: formData.get("pitch"),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please complete the author application fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const admin = createSupabaseAdminClient();
  const baseSlug = slugify(parsed.data.penName) || `author-${user.id.slice(0, 8)}`;

  const { data: existing } = await admin
    .from("authors")
    .select("id, status")
    .eq("profile_id", user.id)
    .maybeSingle();

  const socialPayload = {
    author_request_status: "pending",
    author_request_pitch: parsed.data.pitch,
    requested_at: new Date().toISOString(),
  };

  if (existing) {
    const { error } = await admin
      .from("authors")
      .update({
        pen_name: parsed.data.penName,
        country: parsed.data.country || null,
        short_bio: parsed.data.shortBio,
        portrait_url: user.profile?.avatar_url ?? null,
        social_links: socialPayload,
        status: "inactive",
        deleted_at: null,
      })
      .eq("id", existing.id);
    if (error) return { success: false, message: error.message };
  } else {
    // Ensure unique slug
    let slug = baseSlug;
    const { data: slugClash } = await admin
      .from("authors")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (slugClash) {
      slug = `${baseSlug}-${user.id.slice(0, 6)}`;
    }

    const { error } = await admin.from("authors").insert({
      profile_id: user.id,
      pen_name: parsed.data.penName,
      slug,
      country: parsed.data.country || null,
      short_bio: parsed.data.shortBio,
      portrait_url: user.profile?.avatar_url ?? null,
      social_links: socialPayload,
      is_verified: false,
      is_featured: false,
      status: "inactive",
    });
    if (error) return { success: false, message: error.message };
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.roles[0] ?? "reader",
    action: "author_request.submitted",
    entityType: "authors",
    afterState: { pen_name: parsed.data.penName, email: user.email },
  });

  revalidatePath("/reader/profile");
  revalidatePath("/admin/authors");
  return {
    success: true,
    message: "Your request to become a Yuverse Author has been sent to our editorial team for review!",
  };
}

export async function updateReaderSettingsAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Connect Supabase in .env.local to persist reading settings." };
  }
  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Please sign in first." };

  const parsed = readerSettingsSchema.safeParse({
    readerTheme: formData.get("readerTheme"),
    readerFontSize: formData.get("readerFontSize"),
  });

  if (!parsed.success) {
    return { success: false, message: "Invalid reading preferences." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      reader_theme: parsed.data.readerTheme,
      reader_font_size: parsed.data.readerFontSize,
    })
    .eq("id", user.id);

  if (error) return { success: false, message: error.message };

  revalidatePath("/reader/settings");
  return { success: true, message: "Reading preferences saved." };
}

export async function submitReviewAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Connect Supabase in .env.local to submit reviews." };
  }
  const user = await getCurrentUserContext();
  if (!user) return { success: false, message: "Please sign in to write a review." };

  const parsed = submitReviewSchema.safeParse({
    bookId: formData.get("bookId"),
    rating: formData.get("rating"),
    title: formData.get("title") || "",
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check your review fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: ent } = await supabase
    .from("entitlements")
    .select("id")
    .eq("reader_id", user.id)
    .eq("book_id", parsed.data.bookId)
    .eq("status", "active")
    .maybeSingle();

  const { error } = await supabase.from("reviews").upsert(
    {
      book_id: parsed.data.bookId,
      reader_id: user.id,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      body: parsed.data.body,
      is_verified_purchase: Boolean(ent),
      status: "pending",
    },
    { onConflict: "book_id,reader_id" },
  );

  if (error) return { success: false, message: error.message };

  return {
    success: true,
    message: "Thank you! Your review has been submitted for editorial moderation.",
  };
}
