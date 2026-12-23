import { z } from "zod";

export const bookFormSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "Title is required.").max(200),
  subtitle: z.string().trim().max(240).optional().or(z.literal("")),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens."),
  shortDescription: z.string().trim().min(10, "Short description is required.").max(2000),
  fullSynopsis: z.string().trim().max(20000).optional().or(z.literal("")),
  coverImageUrl: z.string().trim().url("Must be a valid URL.").optional().or(z.literal("")),
  language: z.string().trim().min(2).max(60).default("English"),
  isbn: z.string().trim().max(40).optional().or(z.literal("")),
  edition: z.string().trim().max(80).default("First Edition"),
  publicationDate: z.string().optional().or(z.literal("")),
  pageCount: z.coerce.number().int().min(0).max(10000).optional(),
  universeId: z.string().uuid().optional().or(z.literal("")),
  seriesId: z.string().uuid().optional().or(z.literal("")),
  seriesSequence: z.coerce.number().positive().max(999).optional(),
  primaryAuthorId: z.string().uuid().optional().or(z.literal("")),
  priceLkr: z.coerce.number().min(0, "LKR price cannot be negative."),
  priceUsd: z.coerce.number().min(0, "USD price cannot be negative."),
  isFeatured: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).optional().or(z.literal("")),
  seoDescription: z.string().trim().max(320).optional().or(z.literal("")),
});

export const bookStatusReviewSchema = z.object({
  bookId: z.string().uuid(),
  status: z.enum([
    "draft",
    "under_review",
    "approved",
    "scheduled",
    "published",
    "unpublished",
    "archived",
  ]),
  reviewNotes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const authorFormSchema = z.object({
  id: z.string().uuid().optional(),
  penName: z.string().trim().min(2, "Pen name is required.").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens."),
  shortBio: z.string().trim().max(400).optional().or(z.literal("")),
  fullBio: z.string().trim().max(5000).optional().or(z.literal("")),
  portraitUrl: z.string().trim().url("Must be a valid URL.").optional().or(z.literal("")),
  country: z.string().trim().max(80).optional().or(z.literal("")),
  websiteUrl: z.string().trim().url("Must be a valid URL.").optional().or(z.literal("")),
  isFeatured: z.boolean().default(false),
  isVerified: z.boolean().default(false),
});

export const characterFormSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Character name is required.").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens."),
  universeId: z.string().uuid().optional().or(z.literal("")),
  bookId: z.string().uuid().optional().or(z.literal("")),
  portraitUrl: z.string().trim().url("Must be a valid URL.").optional().or(z.literal("")),
  shortDescription: z.string().trim().max(400).optional().or(z.literal("")),
  biography: z.string().trim().max(5000).optional().or(z.literal("")),
  role: z.enum(["main", "supporting", "antagonist", "historical", "mystery"]),
  zodiacSign: z.string().trim().max(40).optional().or(z.literal("")),
  element: z.string().trim().max(40).optional().or(z.literal("")),
  powers: z.string().trim().max(600).optional().or(z.literal("")),
  personality: z.string().trim().max(600).optional().or(z.literal("")),
  isSpoiler: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const universeFormSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Universe name is required.").max(140),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens."),
  tagline: z.string().trim().max(240).optional().or(z.literal("")),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  bannerUrl: z.string().trim().url("Must be a valid URL.").optional().or(z.literal("")),
  isFeatured: z.boolean().default(false),
});

export const seriesFormSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Series name is required.").max(140),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens."),
  universeId: z.string().uuid().optional().or(z.literal("")),
  description: z.string().trim().max(3000).optional().or(z.literal("")),
  isFeatured: z.boolean().default(false),
});

export const reviewModerationSchema = z.object({
  reviewId: z.string().uuid(),
  status: z.enum(["approved", "rejected", "flagged"]),
});

export const royaltyAgreementSchema = z.object({
  bookId: z.string().uuid(),
  authorId: z.string().uuid(),
  contractReference: z.string().trim().min(2).max(100),
  platformSharePct: z.coerce.number().min(0).max(100),
  authorPoolSharePct: z.coerce.number().gt(0).max(100),
});

export const homepageSectionSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(360).optional().or(z.literal("")),
  displayOrder: z.coerce.number().int().min(1).max(50),
  isEnabled: z.boolean(),
});

export const siteSettingUpdateSchema = z.object({
  key: z.string().trim().min(2).max(120),
  valueJson: z.string().trim().min(1),
});

export const roleAssignmentSchema = z.object({
  userId: z.string().uuid(),
  roleSlug: z.enum(["reader", "author", "publishing_admin", "finance_admin", "super_admin"]),
  operation: z.enum(["assign", "revoke"]),
});
