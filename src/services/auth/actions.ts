"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppUrl, getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { sanitizeRedirectPath } from "@/lib/utils/format";
import type { ActionResult } from "@/types/domain";

async function getClientKey(prefix: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${prefix}:${ip}`;
}

export async function loginAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rate = checkRateLimit(await getClientKey("auth:login"), 12, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      success: false,
      message: "Too many sign-in attempts. Please wait a few minutes and try again.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo: formData.get("redirectTo") || undefined,
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please check your email and password.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return {
      success: false,
      message:
        "Supabase credentials are not configured yet. Copy .env.example to .env.local and add your Supabase URL and keys.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      message: "Invalid email or password, or your email has not been verified yet.",
    };
  }

  const destination = sanitizeRedirectPath(parsed.data.redirectTo, "/");
  redirect(destination);
}

export async function registerAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rate = checkRateLimit(await getClientKey("auth:register"), 8, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      success: false,
      message: "Too many registration attempts. Please try again shortly.",
    };
  }

  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return {
      success: false,
      message:
        "Supabase credentials are not configured yet. Copy .env.example to .env.local to enable live account registration.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${getAppUrl()}/auth/callback?next=/`,
      data: {
        full_name: parsed.data.fullName,
        display_name: parsed.data.fullName.split(" ")[0] ?? parsed.data.fullName,
      },
    },
  });

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  return {
    success: true,
    message:
      "Your account has been created. Please check your inbox and verify your email address before signing in.",
  };
}

export async function forgotPasswordAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rate = checkRateLimit(await getClientKey("auth:forgot"), 6, 15 * 60 * 1000);
  if (!rate.allowed) {
    return {
      success: false,
      message: "Too many recovery requests. Please wait before trying again.",
    };
  }

  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return {
      success: false,
      message: "Supabase credentials are not configured yet in .env.local.",
    };
  }

  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getAppUrl()}/auth/callback?next=/reset-password`,
  });

  // Always return a neutral message to prevent account enumeration
  return {
    success: true,
    message:
      "If an account exists for that email address, a password recovery link has been dispatched.",
  };
}

export async function resetPasswordAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return {
      success: false,
      message: "Supabase credentials are not configured yet in .env.local.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      message: "Unable to update password. Please request a fresh recovery link.",
    };
  }

  redirect("/login?reset=success");
}

export async function signOutAction(): Promise<void> {
  const { isConfigured } = getSupabasePublicEnv();
  if (isConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
