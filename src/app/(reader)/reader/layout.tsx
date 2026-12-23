import type { ReactNode } from "react";
import { ReaderShell } from "@/components/layout/ReaderShell";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { requireAuth } from "@/lib/permissions/rbac";

export const dynamic = "force-dynamic";

export default async function ReaderPortalLayout({ children }: { children: ReactNode }) {
  if (!getSupabasePublicEnv().isConfigured) {
    return (
      <ReaderShell userEmail="reader-preview@yuverse.local" isDevPreview={true}>
        {children}
      </ReaderShell>
    );
  }

  const user = await requireAuth("/login?redirect=/reader/dashboard");
  return (
    <ReaderShell
      userEmail={user.email}
      avatarUrl={user.profile?.avatar_url ?? null}
      isDevPreview={false}
    >
      {children}
    </ReaderShell>
  );
}
