import { z } from "zod";

export const authorDraftBookSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "Book title is required.").max(200),
  subtitle: z.string().trim().max(240).optional().or(z.literal("")),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens."),
  shortDescription: z.string().trim().max(2000).optional().or(z.literal("")),
  fullSynopsis: z.string().trim().max(20000).optional().or(z.literal("")),
  coverImageUrl: z.string().trim().url().optional().or(z.literal("")),
  language: z.string().trim().max(60).default("English"),
  isbn: z.string().trim().max(40).optional().or(z.literal("")),
  edition: z.string().trim().max(80).default("First Edition"),
  pageCount: z.coerce.number().int().min(0).max(10000).optional(),
  universeId: z.string().uuid().optional().or(z.literal("")),
  seriesId: z.string().uuid().optional().or(z.literal("")),
  seriesSequence: z.coerce.number().positive().max(999).optional(),
  priceLkr: z.coerce.number().min(0).default(0),
  priceUsd: z.coerce.number().min(0).default(0),
});

export const authorProfileUpdateSchema = z.object({
  penName: z.string().trim().min(2, "Pen name is required.").max(120),
  shortBio: z.string().trim().max(400).optional().or(z.literal("")),
  fullBio: z.string().trim().max(5000).optional().or(z.literal("")),
  portraitUrl: z.string().trim().url().optional().or(z.literal("")),
  country: z.string().trim().max(80).optional().or(z.literal("")),
  websiteUrl: z.string().trim().url().optional().or(z.literal("")),
});

export const manuscriptSignRequestSchema = z.object({
  bookId: z.string().uuid(),
  fileType: z.enum(["preview_pdf", "preview_epub", "manuscript_draft"]),
  filename: z.string().trim().min(3).max(180),
  mimeType: z.enum([
    "application/pdf",
    "application/epub+zip",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ]),
  fileSizeBytes: z.coerce.number().int().min(1).max(104857600),
});
