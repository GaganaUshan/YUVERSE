"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { contactFormSchema, newsletterSchema } from "@/lib/validation/public";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import type { ActionResult } from "@/types/domain";

async function clientRateKey(prefix: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${prefix}:${ip}`;
}

export async function subscribeNewsletterAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rate = checkRateLimit(await clientRateKey("public:newsletter"), 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return { success: false, message: "Too many requests. Please try again later." };
  }

  const parsed = newsletterSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!getSupabasePublicEnv().isConfigured) {
    return {
      success: true,
      message: "Development preview: subscription validated. Connect Supabase to persist subscribers.",
    };
  }

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase
    .from("newsletter_subscribers")
    .upsert({ email: parsed.data.email.toLowerCase(), status: "subscribed" }, { onConflict: "email" });

  if (error) {
    return { success: false, message: "Unable to complete subscription right now." };
  }

  return {
    success: true,
    message: "Welcome to the Yuverse Literary Circle. You are now subscribed.",
  };
}

export async function submitContactAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rate = checkRateLimit(await clientRateKey("public:contact"), 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return { success: false, message: "Too many inquiries sent. Please wait a few minutes." };
  }

  const parsed = contactFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    category: formData.get("category") || "general",
    message: formData.get("message"),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!getSupabasePublicEnv().isConfigured) {
    return {
      success: true,
      message: "Development preview: inquiry validated. Connect Supabase to persist messages.",
    };
  }

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("contact_messages").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    subject: parsed.data.subject,
    category: parsed.data.category,
    message: parsed.data.message,
  });

  if (error) {
    return { success: false, message: "Unable to send your message right now." };
  }

  revalidatePath("/admin/inbox");
  return {
    success: true,
    message: "Thank you for contacting Yuverse. Our editorial team will respond shortly.",
  };
}
