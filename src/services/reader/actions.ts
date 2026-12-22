"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import {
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
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      display_name: parsed.data.displayName,
      bio: parsed.data.bio || null,
      preferred_currency: parsed.data.preferredCurrency,
    })
    .eq("id", user.id);

  if (error) return { success: false, message: error.message };

  revalidatePath("/reader/profile");
  return { success: true, message: "Reader profile updated." };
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
