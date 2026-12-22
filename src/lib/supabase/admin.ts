import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv, getSupabaseServiceRoleKey } from "./env";

/**
 * Server-only Supabase client using the service_role key.
 * Use strictly for verified payment webhooks, system triggers, and audited admin operations.
 * NEVER import this module in any Client Component.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseAdminClient must only run on the server.");
  }

  const { url, isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    throw new Error("Supabase URL is not configured.");
  }

  const serviceRoleKey = getSupabaseServiceRoleKey();

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
