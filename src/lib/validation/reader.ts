import { z } from "zod";

export const readingProgressSchema = z.object({
  bookId: z.string().uuid(),
  currentChapterNumber: z.coerce.number().int().min(1).max(500),
  scrollOffset: z.coerce.number().min(0).max(100).default(0),
  percentComplete: z.coerce.number().min(0).max(100).default(0),
});

export const createBookmarkSchema = z.object({
  bookId: z.string().uuid(),
  chapterNumber: z.coerce.number().int().min(1).max(500),
  positionMarker: z.string().trim().max(120).optional().or(z.literal("")),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export const deleteBookmarkSchema = z.object({
  bookmarkId: z.string().uuid(),
});

export const readerProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  displayName: z.string().trim().min(2, "Display name is required.").max(80),
  avatarUrl: z.string().trim().url("Must be a valid URL.").optional().or(z.literal("")),
  bio: z.string().trim().max(500).optional().or(z.literal("")),
  preferredCurrency: z.enum(["LKR", "USD"]),
});

export const authorRequestSchema = z.object({
  penName: z.string().trim().min(2, "Pen name is required.").max(120),
  country: z.string().trim().max(80).optional().or(z.literal("")),
  shortBio: z.string().trim().min(10, "Please share a short author bio (at least 10 characters).").max(400),
  pitch: z.string().trim().min(10, "Briefly tell us what you plan to publish.").max(1500),
});

export const readerSettingsSchema = z.object({
  readerTheme: z.enum(["midnight", "dark", "light"]),
  readerFontSize: z.coerce.number().int().min(14).max(28),
});

export const submitReviewSchema = z.object({
  bookId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(140).optional().or(z.literal("")),
  body: z.string().trim().min(10, "Please share at least 10 characters.").max(2000),
});
