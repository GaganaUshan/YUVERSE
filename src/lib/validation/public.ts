import { z } from "zod";

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Please enter a valid email address."),
  subject: z.string().trim().min(3, "Subject is required.").max(180),
  category: z.enum(["general", "submission", "support", "rights"]).default("general"),
  message: z
    .string()
    .trim()
    .min(15, "Please share at least a brief message (15+ characters).")
    .max(4000),
});
