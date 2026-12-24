import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { sanitizeRedirectPath } from "@/lib/utils/format";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeRedirectPath(searchParams.get("next"), "/");

  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured || !code) {
    return NextResponse.redirect(`${origin}/login?error=invalid_callback`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=verification_failed`);
  }

  // Sync Google OAuth avatar into profiles.avatar_url if user has no avatar yet
  const oauthUser = data.user;
  const oauthAvatar =
    (oauthUser?.user_metadata?.avatar_url as string | undefined) ||
    (oauthUser?.user_metadata?.picture as string | undefined);

  if (oauthUser && oauthAvatar) {
    try {
      const admin = createSupabaseAdminClient();
      await admin
        .from("profiles")
        .update({ avatar_url: oauthAvatar })
        .eq("id", oauthUser.id)
        .is("avatar_url", null);
    } catch {
      // Non-blocking
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
